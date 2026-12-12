#!/bin/bash
# Continuous deployment of keyonduty.com (public website) on the shared server: whatever is on
# GitHub main goes live. Run every minute by user vinci's crontab; silent and cheap while main has
# not moved (one `git ls-remote`). The repository is public and is read anonymously over HTTPS
# (no deploy key, token or credential helper); etc/repo-url, written by
# `KOD_REPO_URL=... bin/install.sh`, switches to SSH with the read-only Deploy Key if it is made
# private later.
#
#   bin/autodeploy.sh            deploy main if it changed since the last deploy
#   bin/autodeploy.sh --force    deploy main now: everything, even if deployed or marked failed
#
# Two deployables, each gated by its own tests:
#   site/ (or shared/) -> site tests + build (etc/build.env) -> site/dist -> `vinci-site publish keyonduty`
#   api/  (or shared/) -> API tests on the test database (etc/test-db.env) -> release api/ + shared/
#                         with snapshot, swap, migrate, restart kod-site-api, /api/health, rollback.
# Nothing goes live unless every gate of the commit passes. The API release is prepared outside the
# live folders (run/deploy/api.next + shared.next, node_modules included), swapped in with a local
# copy, and rolled back from a full local snapshot if /api/health is not ok (database migrations
# are not reversed). Builds run in src/ (a clone of the repository) with nice/ionice so the other
# sites on the server keep their CPU and disk. Everything (code, node_modules, npm cache, state,
# logs) stays under KOD_BASE. Nothing of leadtocall60.com (folder leadtocall, ports 3021/3421) or
# vinci-intelligence.com (folder vinciintelligence, ports 3027/3427), their PM2 or crontab lines
# is ever touched.

# Same clean environment for cron and for manual runs: nothing from an interactive shell (test DB
# credentials, AWS_*, NODE_ENV, VITE_*...) can leak into the API through pm2 or into a build.
if [ -z "${KOD_CLEAN_ENV:-}" ]; then
  exec env -i KOD_CLEAN_ENV=1 HOME="${HOME:-/home/vinci}" LOGNAME="${LOGNAME:-vinci}" USER="${USER:-vinci}" \
    LANG=C.UTF-8 /bin/bash /var/www/html/keyonduty/bin/autodeploy.sh "$@"
fi
set -uo pipefail

# shellcheck source=env.sh
. /var/www/html/keyonduty/bin/env.sh

REPO_URL_DEFAULT="https://github.com/mmalves-ai/keyonduty-website.git"   # public repo: anonymous HTTPS
REPO_URL_FILE="$KOD_BASE/etc/repo-url"   # optional one-line override (install.sh KOD_REPO_URL=...)
BRANCH=main
SRC="$KOD_BASE/src"
STATE="$KOD_BASE/run/deploy"
LOG="$LOG_DIR/autodeploy.log"
BUILD_ENV="$KOD_BASE/etc/build.env"       # VITE_* for the production build of site/ (build step only)
TEST_DB_ENV="$KOD_BASE/etc/test-db.env"   # own test database and user, never production's
HEALTH_URL="http://127.0.0.1:3032/api/health"
KOD_SITE_HELPER=/usr/local/sbin/vinci-site   # root helper (sudo), see deploy/shared-host/root/
SITE_NAME=keyonduty                       # vinci-site site serving site/dist
API_APP=kod-site-api
RETRY_AFTER=600         # seconds before retrying a failed commit, times the attempt count...
RETRY_MAX=21600         # ...capped at 6 h: a commit is never dropped (failures may be transient)
HOST_FILES=(env.sh boot.sh ecosystem.config.cjs notify.mjs install.sh autodeploy.sh)

FORCE=0
case "${1:-}" in
  '') ;;
  --force) FORCE=1 ;;
  --selftest)   # used before self-install: proves the script and env.sh load cleanly under env -i
    command -v node >/dev/null && command -v pm2 >/dev/null && [ -d "$KOD_BASE" ]; exit ;;
  *) echo "usage: autodeploy.sh [--force]" >&2; exit 2 ;;
esac

umask 077
mkdir -p "$STATE"

# One run at a time (cron fires every minute; a build can take longer). Every command that may
# start a long-lived process (pm2, sudo) gets 9>&- so it never inherits the lock.
# Cron skips if busy; --force (manual) waits up to 30 min for the running deploy to finish.
exec 9>"$KOD_BASE/run/autodeploy.lock"
if [ "$FORCE" = 1 ]; then
  flock -w 1800 9 || { echo "autodeploy: another deploy is still running" >&2; exit 1; }
else
  flock -n 9 || exit 0
fi

log() { printf '%s %s\n' "$(date -u +%FT%TZ)" "$*" >>"$LOG"; }
warn_once() {   # warn_once <key> <message>: at most once an hour per key
  if [ -z "$(find "$STATE/warn.$1" -mmin -60 2>/dev/null)" ]; then log "WARN $2"; touch "$STATE/warn.$1"; fi
}
notify() {   # e-mail the owner (best effort; needs SES working)
  timeout 60 node "$KOD_BASE/bin/notify.mjs" "$1" "$2" >>"$STATE/last-run.log" 2>&1 9>&- || log "  (notification e-mail not sent)"
}

# Logs that pm2-logrotate does not cover (it rotates only PM2's out/err files): this script's own
# log, boot.sh's, the retention job's and MariaDB's error log (written by mariadbd itself, log-error in my.cnf). Each one
# over LOG_MAX_BYTES becomes <name>.1.gz (one generation kept, the older one is dropped).
LOG_MAX_BYTES=$(( 10 * 1024 * 1024 ))
rotate_logs() {
  local f size
  for f in "$LOG" "$LOG_DIR/boot.log" "$LOG_DIR/mariadb.err.log" "$LOG_DIR/mariadb-install-db.log" "$LOG_DIR/retention.log"; do
    size=$(stat -c %s "$f" 2>/dev/null) || continue
    [ "$size" -gt "$LOG_MAX_BYTES" ] || continue
    mv -f "$f" "$f.1" && gzip -f "$f.1" || continue
    case $f in
      */mariadb.err.log)   # mariadbd keeps writing to the renamed file until it reopens its log
        timeout 30 mariadb-admin --defaults-file="$KOD_MYCNF" --connect-timeout=5 flush-error-log >/dev/null 2>&1 9>&- || true ;;
    esac
    log "rotated $(basename "$f") ($size bytes) to $(basename "$f").1.gz"
  done
}
rotate_logs

# Publishing state of the site (see step 6). site-registered: `vinci-site show` once succeeded, so
# from then on a failing helper is an error, never "not registered yet". site-unpublished: the
# build in site/dist has not been published yet (helper said not registered): retried every 5
# minutes even while main does not move, so a later registration needs no new site commit.
SITE_REGISTERED="$STATE/site-registered"
SITE_UNPUBLISHED="$STATE/site-unpublished"
helper_ok() { [ -x "$KOD_SITE_HELPER" ] && timeout 60 sudo -n "$KOD_SITE_HELPER" show "$SITE_NAME" >/dev/null 2>&1 9>&-; }
site_publish() {   # site_publish: publish site/dist and record the state; 1 = not published
  timeout 600 sudo -n "$KOD_SITE_HELPER" publish "$SITE_NAME" 9>&- || return 1
  touch "$SITE_REGISTERED"; rm -f "$SITE_UNPUBLISHED"
}

REPO_URL=$REPO_URL_DEFAULT
[ -s "$REPO_URL_FILE" ] && REPO_URL=$(head -n1 "$REPO_URL_FILE" | tr -d '[:space:]')
if ! [[ "$REPO_URL" =~ ^(https://github\.com/|git@github\.com:|ssh://git@github\.com/)mmalves-ai/keyonduty-website(\.git)?$ ]]; then
  warn_once repourl "etc/repo-url holds an unexpected URL ($(printf '%s' "$REPO_URL" | cut -c1-120)); nothing deployed"
  [ "$FORCE" = 1 ] && { echo "autodeploy: unexpected repository URL in etc/repo-url" >&2; exit 1; }
  exit 0
fi
# Never a prompt, a credential helper or user/system git config (insteadOf, hooks); stalled
# transfers abort (lowSpeed) and every network command also runs under `timeout`.
GIT=(git -c advice.detachedHead=false -c protocol.version=2 -c core.hooksPath=/dev/null -c credential.helper=
  -c http.lowSpeedLimit=1000 -c http.lowSpeedTime=60)
export GIT_TERMINAL_PROMPT=0 GIT_CONFIG_NOSYSTEM=1 GIT_CONFIG_GLOBAL=/dev/null
case $REPO_URL in
  git@*|ssh://*)
    # Private repository: read-only GitHub Deploy Key of this repository and GitHub's pinned host
    # key, both in etc/ (nothing in ~/.ssh). ED25519 host key: SHA256:+DiY3wvvV6TuJJhbpZisF/zLDA0zPMSvHdkr4UvCOqU
    export GIT_SSH_COMMAND="ssh -F /dev/null -i $KOD_BASE/etc/github_deploy_key -o IdentitiesOnly=yes \
-o UserKnownHostsFile=$KOD_BASE/etc/known_hosts.github -o StrictHostKeyChecking=yes -o BatchMode=yes -o ConnectTimeout=15"
    ;;
esac

# --- 1. Has main moved? ----------------------------------------------------------------------
LS_ERR="$STATE/ls-remote.err"
REMOTE_SHA=$(timeout 30 "${GIT[@]}" ls-remote "$REPO_URL" "refs/heads/$BRANCH" 2>"$LS_ERR" | cut -f1)
if ! [[ "$REMOTE_SHA" =~ ^[0-9a-f]{40}$ ]]; then
  warn_once github "cannot read $BRANCH from GitHub ($(tr '\n' ' ' <"$LS_ERR" | cut -c1-200)); will keep trying every minute"
  [ "$FORCE" = 1 ] && { echo "autodeploy: cannot read $BRANCH from GitHub: $(head -c 300 "$LS_ERR")" >&2; exit 1; }
  exit 0
fi

DEPLOYED_SHA=$(cat "$STATE/deployed.sha" 2>/dev/null || true)
F_SHA=; F_COUNT=0; F_AT=0
[ -f "$STATE/failed" ] && read -r F_SHA F_COUNT F_AT <"$STATE/failed"
[[ "$F_COUNT" =~ ^[0-9]+$ ]] || F_COUNT=0
[[ "$F_AT" =~ ^[0-9]+$ ]] || F_AT=0
[ "$F_SHA" = "$REMOTE_SHA" ] || F_COUNT=0
if [ "$FORCE" = 0 ]; then
  if [ "$REMOTE_SHA" = "$DEPLOYED_SHA" ]; then
    # Deployed, but its site build is still waiting for `vinci-site` registration: try again.
    if [ -f "$SITE_UNPUBLISHED" ] && [ -z "$(find "$SITE_UNPUBLISHED" -mmin -5 2>/dev/null)" ] \
       && [ -f "$KOD_BASE/site/dist/index.html" ]; then
      touch "$SITE_UNPUBLISHED"
      if helper_ok; then
        if site_publish >>"$STATE/last-run.log" 2>&1; then
          log "site of ${DEPLOYED_SHA:0:7} published (vinci-site $SITE_NAME is registered now): site live"
        else
          warn_once publish "vinci-site publish $SITE_NAME failed for ${DEPLOYED_SHA:0:7}; retrying every 5 minutes"
        fi
      fi
    fi
    exit 0
  fi
  if [ "$F_COUNT" -gt 0 ]; then
    WAIT=$(( RETRY_AFTER * F_COUNT )); [ "$WAIT" -gt "$RETRY_MAX" ] && WAIT=$RETRY_MAX
    [ $(( $(date +%s) - F_AT )) -lt "$WAIT" ] && exit 0
  fi
fi

SHORT=${REMOTE_SHA:0:7}
PREV_SHORT=${DEPLOYED_SHA:0:7}
STEP_LOG="$STATE/last-run.log"
: >"$STEP_LOG"
log "START $SHORT (deployed: ${PREV_SHORT:-none})$([ "$FORCE" = 1 ] && echo ' --force')"

write_status() {   # run/deploy/status.json: result of the last attempt
  printf '{"result":"%s","commit":"%s","deployed":"%s","at":"%s","detail":"%s"}\n' \
    "$1" "$REMOTE_SHA" "$(cat "$STATE/deployed.sha" 2>/dev/null)" "$(date -u +%FT%TZ)" \
    "$(printf '%s' "$2" | tr '"\\\n\t' "'/  " | tr -d '\000-\037')" >"$STATE/status.json"
}
API_LIVE=0   # 1 once the new API passed its health check (step 5): a later failure is partial
fail() {
  local count=$(( F_COUNT + 1 )) served
  echo "$REMOTE_SHA $count $(date +%s)" >"$STATE/failed"
  write_status failed "$*"
  log "FAIL $SHORT (attempt $count): $*"
  if [ "$API_LIVE" = 1 ]; then
    served="The API of $SHORT is live; the site and server files were not updated (still ${PREV_SHORT:-the previous release})."
  else
    served="Production keeps serving ${PREV_SHORT:-the previous release}."
  fi
  echo "autodeploy: FAIL $SHORT: $*" >&2
  notify "FAILED: $SHORT $([ "$API_LIVE" = 1 ] && echo 'only partly deployed (API live)' || echo 'not deployed') ($*)" "Commit $REMOTE_SHA was not deployed (attempt $count): $*

$served Automatic retry in about $(( RETRY_AFTER * count / 60 > RETRY_MAX / 60 ? RETRY_MAX / 60 : RETRY_AFTER * count / 60 )) minutes, or push a fix.

$(tail -n 40 "$STEP_LOG")"
  exit 1
}
postpone() {   # environment problem, not the commit's fault: retry next minute, no attempt used
  warn_once "$1" "$2: deploy of $SHORT postponed"
  write_status postponed "$2"
  [ "$FORCE" = 1 ] && { echo "autodeploy: postponed: $2" >&2; exit 75; }
  exit 0
}

# Runs a step with its output in the step log; on failure, copies the tail into the main log.
step() {
  local name=$1; shift
  echo "### $name" >>"$STEP_LOG"
  if ! "$@" >>"$STEP_LOG" 2>&1; then
    tail -n 25 "$STEP_LOG" | sed 's/^/    | /' >>"$LOG"
    return 1
  fi
}

# --- 2. Check out the commit -----------------------------------------------------------------
# Locks left by a run killed mid-git (reboot, OOM): nobody else uses src/ while we hold flock.
if [ -d "$SRC/.git" ]; then
  rm -f "$SRC/.git/index.lock" "$SRC/.git/packed-refs.lock" "$SRC/.git/shallow.lock"
  find "$SRC/.git/refs" -name '*.lock' -type f -delete 2>/dev/null
fi
if [ ! -d "$SRC/.git" ]; then
  rmdir "$SRC" 2>/dev/null   # git clones only into a missing or empty folder (install.sh makes it)
  step "clone" timeout 300 "${GIT[@]}" clone --quiet --no-checkout "$REPO_URL" "$SRC" || fail "git clone"
fi
# Always from REPO_URL (not whatever origin src/ was cloned from), so etc/repo-url takes effect.
"${GIT[@]}" -C "$SRC" remote set-url origin "$REPO_URL" 2>/dev/null \
  || "${GIT[@]}" -C "$SRC" remote add origin "$REPO_URL" 2>/dev/null
step "fetch" timeout 300 "${GIT[@]}" -C "$SRC" fetch --quiet --prune --no-tags "$REPO_URL" \
  "+refs/heads/$BRANCH:refs/remotes/origin/$BRANCH" || fail "git fetch"
"${GIT[@]}" -C "$SRC" cat-file -e "$REMOTE_SHA^{commit}" 2>/dev/null || fail "commit $SHORT not found after fetch"
step "checkout" "${GIT[@]}" -C "$SRC" checkout --quiet --force --detach "$REMOTE_SHA" || fail "git checkout"
# Drop leftovers of earlier builds (dist, temp files), keeping installed build dependencies.
step "clean" "${GIT[@]}" -C "$SRC" clean -ffdxq -e /site/node_modules/ -e /api/node_modules/ \
  -e /shared/node_modules/ || fail "git clean"

# What changed since the deployed commit? Unknown base (first run, force push) or --force: all.
# shared/ (plans, sample data) is part of both deployables.
SITE_CHANGED=1; API_CHANGED=1; HOST_CHANGED=1; APACHE_CHANGED=0
if [ "$FORCE" = 0 ] && [ -n "$DEPLOYED_SHA" ] && "${GIT[@]}" -C "$SRC" cat-file -e "$DEPLOYED_SHA^{commit}" 2>/dev/null; then
  CHANGED=$("${GIT[@]}" -C "$SRC" diff --no-renames --name-only "$DEPLOYED_SHA" "$REMOTE_SHA")
  grep -qE '^(site|shared)/' <<<"$CHANGED" || SITE_CHANGED=0
  grep -qE '^(api|shared)/' <<<"$CHANGED" || API_CHANGED=0
  grep -q '^deploy/shared-host/' <<<"$CHANGED" || HOST_CHANGED=0
  grep -q '^deploy/apache/' <<<"$CHANGED" && APACHE_CHANGED=1
fi
[ -d "$SRC/api" ] || API_CHANGED=0   # nothing to release (yet)

# Server files: validate all of them before installing any (a broken autodeploy.sh or env.sh
# would stop deployments for good). Which ones differ from what is installed?
NEW_HOST=()
if [ "$HOST_CHANGED" = 1 ]; then
  for f in "${HOST_FILES[@]}"; do
    src_f="$SRC/deploy/shared-host/$f"
    [ -f "$src_f" ] || continue
    cmp -s "$src_f" "$KOD_BASE/bin/$f" && continue
    case $f in
      *.sh) step "check bin/$f" bash -n "$src_f" || fail "deploy/shared-host/$f: syntax error" ;;&
      env.sh) step "run bin/env.sh" env -i HOME="$HOME" /bin/bash -euc '. "$1"; [ -d "$KOD_BASE" ] && command -v node && command -v pm2' _ "$src_f" \
                || fail "deploy/shared-host/env.sh does not run cleanly" ;;
      *.cjs|*.mjs) step "check bin/$f" node --check "$src_f" || fail "deploy/shared-host/$f: syntax error" ;;
    esac
    NEW_HOST+=("$f")
  done
  if [[ " ${NEW_HOST[*]} " == *" autodeploy.sh "* ]]; then
    step "run bin/autodeploy.sh --selftest" env -i KOD_CLEAN_ENV=1 HOME="$HOME" /bin/bash "$SRC/deploy/shared-host/autodeploy.sh" --selftest \
      || fail "deploy/shared-host/autodeploy.sh fails its self-test"
  fi
  [[ " ${NEW_HOST[*]} " == *" ecosystem.config.cjs "* ]] && [ -d "$SRC/api" ] && API_CHANGED=1   # apply new app settings
  if [ -f "$SRC/deploy/shared-host/my.cnf" ] && ! cmp -s "$SRC/deploy/shared-host/my.cnf" "$KOD_BASE/etc/my.cnf"; then
    log "  NOTE deploy/shared-host/my.cnf differs from etc/my.cnf: not applied automatically (needs a MariaDB restart)"
  fi
fi
[ "$APACHE_CHANGED" = 1 ] && log "  NOTE deploy/apache/ changed: not applied automatically (sudo vinci-site apply $SITE_NAME < deploy/apache/keyonduty.body.conf)"
log "  changes: site=$SITE_CHANGED api=$API_CHANGED host=${NEW_HOST[*]:-none}"

install_host() {   # install_host <file>: copy then rename (a running bash keeps the old inode)
  install -m 700 "$SRC/deploy/shared-host/$1" "$KOD_BASE/bin/.$1.new" && mv -f "$KOD_BASE/bin/.$1.new" "$KOD_BASE/bin/$1"
}

# --- 3. Preconditions (not the commit's fault: postpone, no attempt used) --------------------
pm2_alive() { kill -0 "$(cat "$PM2_HOME/pm2.pid" 2>/dev/null)" 2>/dev/null; }
if [ "$API_CHANGED" = 1 ]; then
  pm2_alive || postpone pm2 "project PM2 daemon not running (run bin/boot.sh)"
  mariadb-admin --defaults-file="$KOD_MYCNF" --connect-timeout=5 ping >/dev/null 2>&1 \
    || postpone mariadb "MariaDB (kod-mariadb) not answering"
  [ -r "$TEST_DB_ENV" ] || postpone testdb "etc/test-db.env missing (run bin/install.sh)"
  [ -r "$KOD_BASE/api/.env" ] || postpone apienv "api/.env missing (run bin/install.sh)"
fi
if [ "$SITE_CHANGED" = 1 ]; then
  [ -r "$BUILD_ENV" ] || postpone buildenv "etc/build.env missing (run bin/install.sh)"
  # Registered site: the helper must answer before anything goes live (sudoers, lock, registry).
  if [ -f "$SITE_REGISTERED" ]; then
    helper_ok || postpone helper "sudo -n vinci-site show $SITE_NAME fails (site registered before)"
  fi
fi

# --- 4. Gates: tests and build ---------------------------------------------------------------
build_deps() {   # build_deps <dir> <stamp>: npm ci in src/ only when the lockfile changed
  local dir=$1 stamp="$STATE/$2.lock.sha" want
  want=$(sha256sum "$dir/package-lock.json" | cut -d' ' -f1)
  [ -d "$dir/node_modules" ] && [ "$(cat "$stamp" 2>/dev/null)" = "$want" ] && return 0
  rm -f "$stamp"
  (cd "$dir" && nice -n 10 ionice -c3 timeout 900 npm ci --no-audit --no-fund) && echo "$want" >"$stamp"
}
[ -f "$SRC/shared/package-lock.json" ] && { [ "$SITE_CHANGED" = 1 ] || [ "$API_CHANGED" = 1 ]; } && {
  step "shared: npm ci" build_deps "$SRC/shared" src-shared || fail "shared: npm ci"
}
if [ "$SITE_CHANGED" = 1 ]; then
  step "site: npm ci" build_deps "$SRC/site" src-site || fail "site: npm ci"
  # Tests in the clean environment; the build alone sees etc/build.env (public VITE_* values).
  step "site: test" bash -c "cd '$SRC/site' && nice -n 10 ionice -c3 timeout 600 npm test" || fail "site: tests"
  step "site: build" bash -c "set -a; . '$BUILD_ENV'; set +a; cd '$SRC/site' && nice -n 10 ionice -c3 timeout 900 npm run build" \
    || fail "site: build"
  [ -f "$SRC/site/dist/index.html" ] || fail "site: dist/index.html missing after build"
fi
if [ "$API_CHANGED" = 1 ]; then
  step "api: npm ci (tests)" build_deps "$SRC/api" src-api || fail "api: npm ci"
  # Own database and user (etc/test-db.env): tests never see production's .env or data.
  step "api: test" bash -c "set -a; . '$TEST_DB_ENV'; set +a; export NODE_ENV=test; cd '$SRC/api' && nice -n 10 ionice -c3 timeout 600 npm test" \
    || fail "api: tests"
fi

# --- 5. Release the API (api/ + shared/: the API imports ../shared at runtime) ---------------
health_ok() {   # the API answers {"status":"ok"} and PM2 shows it online without restarts
  local i ok=0
  for i in $(seq 1 20); do
    if curl -fsS --max-time 3 "$HEALTH_URL" 2>/dev/null | grep -q '"status":"ok"'; then ok=1; break; fi
    sleep 1
  done
  [ "$ok" = 1 ] || { echo "health: $HEALTH_URL not ok"; return 1; }
  sleep 5
  timeout 30 pm2 jlist 2>/dev/null 9>&- | node -e '
    let s = "";
    process.stdin.on("data", (d) => (s += d)).on("end", () => {
      let list = [];
      try { list = JSON.parse(s); } catch { console.log("health: cannot read pm2 jlist"); process.exit(1); }
      const name = process.argv[1];
      const p = list.find((x) => x.name === name);
      if (!p || p.pm2_env.status !== "online" || p.pm2_env.restart_time > 0) {
        console.log(`health: ${name} is ${p ? p.pm2_env.status + ", restarts " + p.pm2_env.restart_time : "missing"}`);
        process.exit(1);
      }
    });' "$API_APP"
}
api_reload() {   # delete + start: the new process gets exactly the ecosystem env (a reload would
                 # merge in whatever env the old process had); same short downtime in fork mode
  timeout 60 pm2 delete "$API_APP" >/dev/null 2>&1 9>&-
  timeout 180 pm2 start "$KOD_BASE/bin/ecosystem.config.cjs" --only "$API_APP" 9>&-
}
# Release units: live folder, staged copy, snapshot. api/.env is never touched.
PKGS=(api shared)
live_dir() { echo "$KOD_BASE/$1"; }
next_dir() { echo "$STATE/$1.next"; }
prev_dir() { echo "$STATE/$1.prev"; }
SYNC_EXCL=(--exclude /.env)

stage_pkg() {   # stage_pkg <pkg>: files + production node_modules, away from the live folder
  local pkg=$1 live next
  live=$(live_dir "$pkg"); next=$(next_dir "$pkg")
  mkdir -p "$next" || return 1
  if [ ! -d "$SRC/$pkg" ]; then find "$next" -mindepth 1 -delete; return 0; fi   # folder removed from the repo
  rsync -a --delete --exclude /node_modules/ "${SYNC_EXCL[@]}" --exclude /test/ "$SRC/$pkg/" "$next/" || return 1
  [ -f "$next/package-lock.json" ] || { rm -rf "$next/node_modules"; return 0; }
  # Unchanged lockfile: copy the live node_modules (local, no network); else npm ci there.
  if cmp -s "$next/package-lock.json" "$live/package-lock.json" && [ -f "$live/node_modules/.package-lock.json" ]; then
    rsync -a --delete "$live/node_modules/" "$next/node_modules/"
  else
    (cd "$next" && nice -n 10 ionice -c3 timeout 900 npm ci --omit=dev --no-audit --no-fund)
  fi
}
sync_pkg() {   # sync_pkg <from> <to> (first release: an empty live folder is a valid snapshot)
  mkdir -p "$1" "$2" && rsync -a --delete "${SYNC_EXCL[@]}" "$1/" "$2/"
}

if [ "$API_CHANGED" = 1 ]; then
  # a) Prepare the release away from the live folders, node_modules included.
  for p in "${PKGS[@]}"; do
    step "$p: stage" stage_pkg "$p" || fail "$p: stage release"
  done
  # b) Full local snapshot of what is live now (files + node_modules + PM2 app settings).
  # (not when a failed rollback left the live folders half-restored: keep the last good snapshot)
  if [ ! -e "$STATE/live-dirty" ]; then
    for p in "${PKGS[@]}"; do
      step "$p: snapshot" sync_pkg "$(live_dir "$p")" "$(prev_dir "$p")" || fail "$p: snapshot"
    done
  fi
  cp -p "$KOD_BASE/bin/ecosystem.config.cjs" "$STATE/ecosystem.prev.cjs" || fail "api: snapshot ecosystem"

  RELOADED=0
  rollback() {   # local copies only; restart only if the new code was actually started
    log "  ROLLBACK api to ${PREV_SHORT:-the previous release}"
    local p ok=1
    for p in "${PKGS[@]}"; do
      step "$p: rollback files" sync_pkg "$(prev_dir "$p")" "$(live_dir "$p")" || ok=0
    done
    step "api: rollback ecosystem" install -m 700 "$STATE/ecosystem.prev.cjs" "$KOD_BASE/bin/ecosystem.config.cjs" || ok=0
    if [ "$ok" = 0 ]; then
      touch "$STATE/live-dirty"
      log "  ERROR rollback could not restore the files; $API_APP left as is"
      notify "URGENT: API rollback incomplete ($SHORT)" "Restoring the previous API files failed. Check $LOG on the server."
      return
    fi
    rm -f "$STATE/live-dirty"
    [ "$RELOADED" = 1 ] || return 0
    if step "api: rollback restart" api_reload && step "api: rollback health" health_ok; then
      log "  rollback ok: previous API is serving"
    else
      log "  ERROR previous API is not healthy either"
      notify "URGENT: API down after rollback ($SHORT)" "$API_APP is not healthy after rolling back. Check $LOG on the server."
    fi
  }

  # c) Swap in: new PM2 settings, files and modules (local copy), migrate, restart, check.
  if [[ " ${NEW_HOST[*]} " == *" ecosystem.config.cjs "* ]]; then
    step "install bin/ecosystem.config.cjs" install_host ecosystem.config.cjs || { rollback; fail "install ecosystem"; }
  fi
  for p in "${PKGS[@]}"; do
    step "$p: swap in" sync_pkg "$(next_dir "$p")" "$(live_dir "$p")" || { rollback; fail "$p: swap in"; }
  done
  chmod 700 "$KOD_BASE/api" "$KOD_BASE/shared"
  step "api: migrate" bash -c "cd '$KOD_BASE/api' && timeout 300 npm run migrate" || { rollback; fail "api: migrate"; }
  RELOADED=1
  step "api: restart" api_reload || { rollback; fail "api: pm2 restart"; }
  step "api: health" health_ok || { rollback; fail "api: /api/health not ok after restart (migrations, if any, stay applied)"; }
  rm -f "$STATE/live-dirty"
  API_LIVE=1
  log "  api live"
fi

# --- 6. Release the site ---------------------------------------------------------------------
if [ "$SITE_CHANGED" = 1 ]; then
  # --delay-updates: new files land together at the end.
  step "site: sync build" rsync -a --delete-after --delay-updates --exclude /.well-known/acme-challenge/ \
    --chmod=D755,F644 "$SRC/site/dist/" "$KOD_BASE/site/dist/" || fail "site: sync build"
  # With the root helper installed and the site registered, Apache serves a root-owned copy made
  # by `vinci-site publish` (no symlink can leave the build). Before that, nothing is public.
  # "Not registered" is a state, not a fallback: once the site was registered, a failing helper
  # fails the deploy (retried, e-mailed) instead of leaving the old copy online in silence.
  if [ -f "$SITE_REGISTERED" ] || helper_ok; then
    step "site: publish" site_publish || fail "site: vinci-site publish $SITE_NAME"
    log "  site live"
  else
    touch "$SITE_UNPUBLISHED"
    log "  site built into site/dist (vinci-site $SITE_NAME not registered yet: not published; retried every 5 minutes)"
  fi
fi

# --- 7. Remaining server files (validated above); autodeploy.sh itself last ------------------
for f in "${NEW_HOST[@]}"; do
  [ "$f" = autodeploy.sh ] && continue
  [ "$f" = ecosystem.config.cjs ] && [ "$API_CHANGED" = 1 ] && continue   # installed in step 5
  step "install bin/$f" install_host "$f" || fail "install bin/$f"
  log "  updated bin/$f"
done
if [[ " ${NEW_HOST[*]} " == *" autodeploy.sh "* ]]; then
  step "install bin/autodeploy.sh" install_host autodeploy.sh || fail "install bin/autodeploy.sh"
  log "  updated bin/autodeploy.sh"
fi

echo "$REMOTE_SHA" >"$STATE/deployed.sha"
rm -f "$STATE/failed"
SUBJECT=$("${GIT[@]}" -C "$SRC" log -1 --format=%s "$REMOTE_SHA" 2>/dev/null)
write_status ok "$SUBJECT"
log "DONE $SHORT $SUBJECT"
if [ "$F_COUNT" -gt 0 ]; then
  notify "Deployed $SHORT after $F_COUNT failed attempt(s)" "$SUBJECT"
fi
exit 0
