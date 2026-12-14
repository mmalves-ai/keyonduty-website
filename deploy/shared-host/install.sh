#!/bin/bash
# One-time bootstrap of keyonduty.com (public website + its small API) on the shared server
# (srv1325093). Run AS USER vinci, after root created the site folder with
# `sudo vinci-site create keyonduty keyonduty`.
#
#   bash deploy/shared-host/install.sh        (from a checkout, e.g. /var/www/html/keyonduty/src)
#
# Idempotent: re-running only adds what is missing. It never regenerates an existing secret,
# password, key, database or .env file, and never removes crontab lines. It never touches the
# other sites: leadtocall60.com (folder leadtocall, ports 3021/3421) and vinci-intelligence.com
# (folder vinciintelligence, ports 3027/3427), their PM2 daemons or their crontab lines.
#
# Code source, first match wins: the checkout this script sits in, the existing clone in src/, or
# a fresh clone of GitHub main. The repository is public: it is read anonymously over HTTPS
# (no deploy key, no token, no credential helper). If it is made private later, switch to SSH with
# a read-only Deploy Key: `KOD_REPO_URL=git@github.com:mmalves-ai/keyonduty-website.git bash
# bin/install.sh` writes etc/repo-url (read by autodeploy.sh too) and generates
# etc/github_deploy_key; KOD_REPO_URL=<the https URL> switches back. Without KOD_REPO_URL the
# saved etc/repo-url, else the public HTTPS URL, is used.
# Optional overrides: KOD_NODE_VERSION (default: latest v24.x), KOD_MARIADB_VERSION (default:
# latest 11.8.x on archive.mariadb.org).
#
# Runtime downloads are trusted through the release signatures, not the download host: the
# checksum lists of Node.js and MariaDB are verified with gpgv against the public keys pinned in
# deploy/shared-host/keys/ (Node.js active releasers, MariaDB Signing Key 177F4010...C74CD1D8),
# then the tarball is checked against the signed list. PM2 and pm2-logrotate are pinned versions.
set -euo pipefail

BASE=/var/www/html/keyonduty
OWNER=vinci
NODE_VERSION="${KOD_NODE_VERSION:-}"
MARIADB_VERSION="${KOD_MARIADB_VERSION:-}"
REPO_URL_DEFAULT="https://github.com/mmalves-ai/keyonduty-website.git"   # public: anonymous HTTPS
REPO_URL_FILE="$BASE/etc/repo-url"   # optional override, one line (written by KOD_REPO_URL=...)
GITHUB_HOST_KEY='github.com ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIOMqqnkVzrm0SdG6UOoqKLsabgH5C9okWi0dh2l9GKJl'
GITHUB_HOST_FP='SHA256:+DiY3wvvV6TuJJhbpZisF/zLDA0zPMSvHdkr4UvCOqU'
DB_PORT=3432
DB_NAME=kod_site
DB_USER=kod_site
TEST_DB_NAME=kod_site_test
TEST_DB_USER=kod_site_test
SITE_URL=https://keyonduty.com
CRON_BOOT="@reboot $BASE/bin/boot.sh"
CRON_DEPLOY="* * * * * $BASE/bin/autodeploy.sh >/dev/null 2>&1"
# Daily retention job (api/scripts/retention.js: contact messages > 24 months, SMS consents revoked
# > 5 years), in the project environment, never two at once; output appended to logs/retention.log.
CRON_RETENTION="17 4 * * * /bin/bash -c '. $BASE/bin/env.sh && cd \"\$KOD_BASE/api\" && date -u && exec flock -n \"\$KOD_BASE/run/retention.lock\" node scripts/retention.js' >>$BASE/logs/retention.log 2>&1"
PM2_VERSION=7.1.4             # pinned: the process supervisor is never an unreviewed @latest
PM2_LOGROTATE_VERSION=3.0.1
HOST_FILES=(env.sh boot.sh ecosystem.config.cjs autodeploy.sh notify.mjs install.sh)

say() { printf '\n== %s\n' "$*"; }
info() { printf '   %s\n' "$*"; }
die() { printf 'install: %s\n' "$*" >&2; exit 1; }

case "${1:-}" in
  '') ;;
  -h|--help) sed -n '2,22p' "$0"; exit 0 ;;
  *) die "unknown argument $1 (usage: install.sh)" ;;
esac

[ "$(id -u)" != 0 ] || die "run as user $OWNER, never as root"
[ "$(id -un)" = "$OWNER" ] || die "run as user $OWNER (you are $(id -un))"
[ -d "$BASE" ] || die "$BASE does not exist: run \`sudo vinci-site create keyonduty keyonduty\` first"
[ -O "$BASE" ] || die "$BASE is not owned by $OWNER"

# Repository URL: KOD_REPO_URL (saved to etc/repo-url below), else etc/repo-url, else public HTTPS.
REPO_URL="${KOD_REPO_URL:-}"
[ -n "$REPO_URL" ] || { [ -s "$REPO_URL_FILE" ] && REPO_URL=$(head -n1 "$REPO_URL_FILE" | tr -d '[:space:]'); }
REPO_URL=${REPO_URL:-$REPO_URL_DEFAULT}
[[ "$REPO_URL" =~ ^(https://github\.com/|git@github\.com:|ssh://git@github\.com/)mmalves-ai/keyonduty-website(\.git)?$ ]] \
  || die "unexpected repository URL $REPO_URL (https://github.com/... or git@github.com:... of mmalves-ai/keyonduty-website)"
REPO_SSH=0
case $REPO_URL in git@*|ssh://*) REPO_SSH=1 ;; esac

TOOLS=(curl tar xz gzip sha256sum openssl git rsync flock crontab awk gpg gpgv timeout)
[ "$REPO_SSH" = 0 ] || TOOLS+=(ssh ssh-keygen)
for tool in "${TOOLS[@]}"; do
  command -v "$tool" >/dev/null || die "missing system tool: $tool"
done

umask 077

# --- 1. Folder tree ------------------------------------------------------------------------
say "Folder tree"
chmod 755 "$BASE"
mkdir -p "$BASE/site/dist"
chmod 755 "$BASE/site" "$BASE/site/dist"
PRIVATE=(api shared runtime data etc run logs bin src tmp)
for d in "${PRIVATE[@]}"; do mkdir -p "$BASE/$d"; chmod 700 "$BASE/$d"; done
mkdir -p "$BASE/run/deploy" "$BASE/runtime/npm-cache"
info "$BASE ready (public: site/ 755; ${PRIVATE[*]}: 700)"

# --- 2. Repository access: anonymous HTTPS (public), or SSH Deploy Key + pinned host key -----
say "Repository access"
if [ -n "${KOD_REPO_URL:-}" ]; then
  printf '%s\n' "$REPO_URL" >"$REPO_URL_FILE.tmp" && chmod 600 "$REPO_URL_FILE.tmp" && mv -f "$REPO_URL_FILE.tmp" "$REPO_URL_FILE"
  info "saved etc/repo-url ($REPO_URL): used by bin/autodeploy.sh from its next run"
fi
if [ "$REPO_SSH" = 0 ]; then
  info "$REPO_URL: public repository, read anonymously over HTTPS (no deploy key, no token)"
elif [ ! -f "$BASE/etc/github_deploy_key" ]; then
  ssh-keygen -q -t ed25519 -N '' -C "vinci@srv1325093 keyonduty-website deploy (read-only)" -f "$BASE/etc/github_deploy_key"
  info "generated etc/github_deploy_key: add etc/github_deploy_key.pub to GitHub (see the end)"
else
  info "kept etc/github_deploy_key"
fi
if [ "$REPO_SSH" = 1 ]; then
  chmod 600 "$BASE/etc/github_deploy_key"
  if [ ! -s "$BASE/etc/known_hosts.github" ]; then
    printf '%s\n' "$GITHUB_HOST_KEY" >"$BASE/etc/known_hosts.github"
    info "wrote etc/known_hosts.github"
  fi
  chmod 600 "$BASE/etc/known_hosts.github"
  ssh-keygen -lf "$BASE/etc/known_hosts.github" | grep -qF "$GITHUB_HOST_FP" \
    || die "etc/known_hosts.github does not hold GitHub's ED25519 key $GITHUB_HOST_FP"
  info "GitHub host key pinned ($GITHUB_HOST_FP)"
fi

# --- 3. Code checkout (kit files and api/.env.example) --------------------------------------
say "Code"
SELF_DIR=$(cd "$(dirname "$(realpath "$0")")" && pwd)
if [ -f "$SELF_DIR/../../deploy/shared-host/env.sh" ] && [ -f "$SELF_DIR/../../docs/ARCHITECTURE.md" ]; then
  REPO=$(cd "$SELF_DIR/../.." && pwd)
elif [ -f "$BASE/src/deploy/shared-host/env.sh" ]; then
  REPO="$BASE/src"
else
  # No prompt, no credential helper, no user/system git config (insteadOf, hooks): an anonymous
  # read of the public repository, or the Deploy Key when REPO_URL is an SSH URL.
  export GIT_TERMINAL_PROMPT=0 GIT_CONFIG_NOSYSTEM=1 GIT_CONFIG_GLOBAL=/dev/null
  if [ "$REPO_SSH" = 1 ]; then
    export GIT_SSH_COMMAND="ssh -F /dev/null -i $BASE/etc/github_deploy_key -o IdentitiesOnly=yes \
-o UserKnownHostsFile=$BASE/etc/known_hosts.github -o StrictHostKeyChecking=yes -o BatchMode=yes -o ConnectTimeout=15"
    hint="is etc/github_deploy_key.pub added to the repository's Deploy keys?"
  else
    hint="is the repository public and github.com reachable over HTTPS?"
  fi
  # An empty repository (nothing pushed yet) answers ls-remote with no refs: exit code 2.
  rc=0; timeout 60 git -c credential.helper= ls-remote --exit-code "$REPO_URL" refs/heads/main >/dev/null || rc=$?
  [ "$rc" = 2 ] && die "main not pushed yet to $REPO_URL: push main first, then run this again"
  [ "$rc" = 0 ] || die "cannot read $REPO_URL ($hint)"
  rmdir "$BASE/src" 2>/dev/null || true
  timeout 300 git -c credential.helper= -c core.hooksPath=/dev/null -c http.lowSpeedLimit=1000 \
    -c http.lowSpeedTime=60 clone --quiet --branch main "$REPO_URL" "$BASE/src" \
    || die "cannot clone $REPO_URL ($hint)"
  chmod 700 "$BASE/src"
  REPO="$BASE/src"
fi
KIT="$REPO/deploy/shared-host"
[ -f "$KIT/env.sh" ] || die "$KIT/env.sh missing"
for k in node-release-keys.asc mariadb-signing-key.asc; do
  [ -s "$KIT/keys/$k" ] || die "$KIT/keys/$k missing (pinned release keys)"
done
info "using $REPO"

# --- 4. Server files -------------------------------------------------------------------------
say "Server files (bin/, etc/my.cnf)"
for f in "${HOST_FILES[@]}"; do
  [ -f "$KIT/$f" ] || continue
  if [ ! -f "$BASE/bin/$f" ]; then
    install -m 700 "$KIT/$f" "$BASE/bin/$f"; info "installed bin/$f"
  elif ! cmp -s "$KIT/$f" "$BASE/bin/$f"; then
    info "bin/$f differs from the checkout: left as is (autodeploy installs validated updates)"
  fi
done
if [ ! -f "$BASE/etc/my.cnf" ]; then
  install -m 600 "$KIT/my.cnf" "$BASE/etc/my.cnf"; info "installed etc/my.cnf"
else
  info "kept etc/my.cnf"
fi

# From here on: the project's own environment (PATH, PM2_HOME, npm cache, TMPDIR...).
# shellcheck source=env.sh
. "$BASE/bin/env.sh"
[ "$KOD_BASE" = "$BASE" ] || die "bin/env.sh points at $KOD_BASE, expected $BASE"
DL="$BASE/tmp/install"
rm -rf "$DL"; mkdir -p "$DL"
trap 'rm -rf "$DL"' EXIT
fetch() { curl --proto '=https' --tlsv1.2 -fsSL --retry 3 --retry-delay 5 -o "$2" "$1"; }
verify_sig() {   # verify_sig <pinned keys .asc> <signature> <signed file>: gpgv, nothing in ~/.gnupg
  local home
  home=$(mktemp -d "$DL/gnupg.XXXXXX")
  gpg --homedir "$home" --batch --quiet --import "$1" 2>/dev/null || return 1
  gpg --homedir "$home" --batch --export >"$home/pinned.gpg" || return 1
  gpgv --keyring "$home/pinned.gpg" "$2" "$3" 2>&1 | sed 's/^/   /'
  return "${PIPESTATUS[0]}"
}

# --- 5. Node.js 24 (official tarball; signed SHASUMS256.txt, SHA256) -------------------------
say "Node.js 24"
if [ -x "$BASE/runtime/node/bin/node" ] && "$BASE/runtime/node/bin/node" -e 'process.exit(process.versions.node.split(".")[0] === "24" ? 0 : 1)'; then
  info "already installed: $("$BASE/runtime/node/bin/node" --version)"
else
  dir=${NODE_VERSION:+v${NODE_VERSION#v}}; dir=${dir:-latest-v24.x}
  fetch "https://nodejs.org/dist/$dir/SHASUMS256.txt" "$DL/SHASUMS256.txt"
  fetch "https://nodejs.org/dist/$dir/SHASUMS256.txt.sig" "$DL/SHASUMS256.txt.sig"
  verify_sig "$KIT/keys/node-release-keys.asc" "$DL/SHASUMS256.txt.sig" "$DL/SHASUMS256.txt" \
    || die "nodejs.org/dist/$dir/SHASUMS256.txt is not signed by a pinned Node.js release key (deploy/shared-host/keys/)"
  tarball=$(grep -oE 'node-v24\.[0-9]+\.[0-9]+-linux-x64\.tar\.xz$' "$DL/SHASUMS256.txt" | head -n1)
  [ -n "$tarball" ] || die "no linux-x64 tarball listed in nodejs.org/dist/$dir/SHASUMS256.txt"
  fetch "https://nodejs.org/dist/$dir/$tarball" "$DL/$tarball"
  (cd "$DL" && grep -E "  $tarball\$" SHASUMS256.txt | sha256sum -c --quiet -) || die "SHA256 mismatch for $tarball"
  rm -rf "$BASE/runtime/node.new"; mkdir -p "$BASE/runtime/node.new"
  tar -xJf "$DL/$tarball" -C "$BASE/runtime/node.new" --strip-components=1 --no-same-owner
  rm -rf "$BASE/runtime/node"; mv "$BASE/runtime/node.new" "$BASE/runtime/node"
  info "installed $("$BASE/runtime/node/bin/node" --version) (release signature + SHA256 verified)"
fi

# --- 6. PM2 (project-local, never the global one) --------------------------------------------
say "PM2"
if [ -x "$BASE/runtime/pm2/node_modules/.bin/pm2" ]; then
  info "already installed: pm2 $(pm2 --version 2>/dev/null | tail -n1)"
else
  mkdir -p "$BASE/runtime/pm2"
  npm install --prefix "$BASE/runtime/pm2" --no-audit --no-fund --save-exact "pm2@$PM2_VERSION" >/dev/null
  info "installed pm2 $(pm2 --version | tail -n1)"
fi

# --- 7. MariaDB 11.8 (archive.mariadb.org bintar; signed tarball, SHA256) ------------
say "MariaDB 11.8"
if [ -x "$BASE/runtime/mariadb/bin/mariadbd" ]; then
  info "already installed: $("$BASE/runtime/mariadb/bin/mariadbd" --version | head -n1)"
else
  if [ -z "$MARIADB_VERSION" ]; then
    fetch "https://archive.mariadb.org/" "$DL/archive.html"
    MARIADB_VERSION=$(grep -oE 'mariadb-11\.8\.[0-9]+/' "$DL/archive.html" | tr -d / | sed 's/^mariadb-//' \
      | sort -t. -k3,3n -u | tail -n1)
    [ -n "$MARIADB_VERSION" ] || die "cannot find a MariaDB 11.8.x release on archive.mariadb.org (set KOD_MARIADB_VERSION)"
  fi
  [[ "$MARIADB_VERSION" =~ ^11\.8\.[0-9]+$ ]] || die "KOD_MARIADB_VERSION must be 11.8.x (got $MARIADB_VERSION)"
  url="https://archive.mariadb.org/mariadb-$MARIADB_VERSION/bintar-linux-systemd-x86_64"
  tarball="mariadb-$MARIADB_VERSION-linux-systemd-x86_64.tar.gz"
  # MariaDB signs each tarball (<tarball>.asc); sha256sums.txt itself is not signed, so the
  # signature check is the trust anchor and the listed SHA256 is a second, transfer-level check.
  fetch "$url/sha256sums.txt" "$DL/sha256sums.txt"
  fetch "$url/$tarball" "$DL/$tarball"
  fetch "$url/$tarball.asc" "$DL/$tarball.asc"
  verify_sig "$KIT/keys/mariadb-signing-key.asc" "$DL/$tarball.asc" "$DL/$tarball" \
    || die "$url/$tarball is not signed by the pinned MariaDB Signing Key (deploy/shared-host/keys/)"
  # sha256sums.txt lines: "<hash>  [*][./]<file>"; compare the listed hash with the download's.
  want=$(awk -v f="$tarball" '{ n = $2; sub(/^\*/, "", n); sub(/^.*\//, "", n) } n == f { print $1; exit }' "$DL/sha256sums.txt")
  [[ "$want" =~ ^[0-9a-f]{64}$ ]] || die "$tarball not listed in $url/sha256sums.txt"
  [ "$(sha256sum "$DL/$tarball" | cut -d' ' -f1)" = "$want" ] || die "SHA256 mismatch for $tarball"
  rm -rf "$BASE/runtime/mariadb.new"; mkdir -p "$BASE/runtime/mariadb.new"
  tar -xzf "$DL/$tarball" -C "$BASE/runtime/mariadb.new" --strip-components=1 --no-same-owner
  rm -rf "$BASE/runtime/mariadb"; mv "$BASE/runtime/mariadb.new" "$BASE/runtime/mariadb"
  info "installed $("$BASE/runtime/mariadb/bin/mariadbd" --version | head -n1) (release signature + SHA256 verified)"
fi
if [ ! -d "$BASE/data/mariadb/mysql" ]; then
  installdb="$BASE/runtime/mariadb/scripts/mariadb-install-db"
  [ -x "$installdb" ] || installdb="$BASE/runtime/mariadb/bin/mariadb-install-db"
  mkdir -p "$BASE/data/mariadb"; chmod 700 "$BASE/data/mariadb"
  # Accounts root@localhost and vinci@localhost, both unix_socket only (no password exists).
  "$installdb" --defaults-file="$BASE/etc/my.cnf" --basedir="$BASE/runtime/mariadb" \
    --datadir="$BASE/data/mariadb" --user="$OWNER" --auth-root-authentication-method=socket \
    --skip-test-db >"$BASE/logs/mariadb-install-db.log" 2>&1 \
    || die "mariadb-install-db failed (see logs/mariadb-install-db.log)"
  info "datadir initialised (unix_socket auth for $OWNER)"
else
  info "datadir already initialised"
fi

# --- 8. Project PM2 + kod-mariadb ------------------------------------------------------------
say "PM2 daemon and kod-mariadb"
db_ping() { mariadb-admin --defaults-file="$KOD_MYCNF" --connect-timeout=3 ping >/dev/null 2>&1; }
if db_ping; then
  info "kod-mariadb answering"
else
  rm -f "$BASE/run/mariadb.sock" "$BASE/run/mariadb.pid"
  pm2 start "$BASE/bin/ecosystem.config.cjs" --only kod-mariadb >/dev/null
  for _ in $(seq 1 60); do db_ping && break; sleep 1; done
  db_ping || die "MariaDB did not start (see logs/mariadb.err.log)"
  info "kod-mariadb started under the project PM2 ($PM2_HOME)"
fi
sql() { mariadb --defaults-file="$KOD_MYCNF" --batch --skip-column-names; }

# --- 9. Secrets files: api/.env, etc/test-db.env, etc/build.env ------------------------------
env_get() {   # env_get <file> <key>: value without surrounding quotes ('' if absent)
  [ -f "$1" ] || return 0
  awk -v k="$2" 'index($0, k "=") == 1 { v = substr($0, length(k) + 2) } END {
      sub(/[ \t]+#.*$/, "", v); gsub(/^["\047]|["\047]$/, "", v); print v }' "$1"
}
env_set() {   # env_set <file> <key> <value>: replace the key's line, or append it
  local tmp="$1.tmp.$$"
  K="$2" V="$3" awk 'BEGIN { k = ENVIRON["K"]; v = ENVIRON["V"] }
    index($0, k "=") == 1 { if (!done) print k "=" v; done = 1; next } { print }
    END { if (!done) print k "=" v }' "$1" >"$tmp" && chmod 600 "$tmp" && mv -f "$tmp" "$1"
}
set_if_empty() {   # set_if_empty <file> <key> <value>: never overwrites an existing value
  if [ -z "$(env_get "$1" "$2")" ]; then env_set "$1" "$2" "$3"; info "$(basename "$1"): $2 generated"; fi
}
rand_hex() { openssl rand -hex "$1"; }

say "api/.env"
APIENV="$BASE/api/.env"
if [ ! -f "$APIENV" ]; then
  if [ -f "$REPO/api/.env.example" ]; then
    install -m 600 "$REPO/api/.env.example" "$APIENV"; info "created from api/.env.example"
  else
    install -m 600 /dev/null "$APIENV"; info "created (api/.env.example not found in $REPO)"
  fi
  # Values of this server, written only when the file is new.
  env_set "$APIENV" NODE_ENV production
  env_set "$APIENV" PORT 3032
  env_set "$APIENV" HOST 127.0.0.1
  env_set "$APIENV" DB_HOST 127.0.0.1
  env_set "$APIENV" DB_PORT "$DB_PORT"
  env_set "$APIENV" DB_NAME "$DB_NAME"
  env_set "$APIENV" DB_USER "$DB_USER"
  env_set "$APIENV" DB_PASSWORD ''
  env_set "$APIENV" SITE_URL "$SITE_URL"
  env_set "$APIENV" MAIL_FROM '"KeyOnDuty <no-reply@keyonduty.com>"'
  env_set "$APIENV" CONTACT_INBOX support@keyonduty.com
  env_set "$APIENV" PRIVACY_INBOX privacy@keyonduty.com
  # SES identity keyonduty.com is verified in sa-east-1. Nothing is e-mailed until the IAM keys
  # are added by hand: then set EMAIL_PROVIDER=ses + AWS_ACCESS_KEY_ID + AWS_SECRET_ACCESS_KEY.
  env_set "$APIENV" AWS_REGION sa-east-1
  env_set "$APIENV" EMAIL_PROVIDER log
  env_set "$APIENV" TRUST_PROXY loopback
fi
chmod 600 "$APIENV"
set_if_empty "$APIENV" DB_PASSWORD "$(rand_hex 24)"
set_if_empty "$APIENV" ENCRYPTION_KEY "$(rand_hex 32)"   # 64 hex chars: AES-256-GCM for phone numbers
set_if_empty "$APIENV" IP_HASH_SALT "$(rand_hex 16)"

say "etc/test-db.env"
TESTENV="$BASE/etc/test-db.env"
if [ ! -f "$TESTENV" ]; then
  pw=$(rand_hex 24)
  cat >"$TESTENV" <<TESTEOF
# API test database (autodeploy's test gate). Never production's database or user.
DB_HOST=127.0.0.1
DB_PORT=$DB_PORT
DB_NAME=$TEST_DB_NAME
DB_USER=$TEST_DB_USER
DB_PASSWORD=$pw
TEST_DB_HOST=127.0.0.1
TEST_DB_PORT=$DB_PORT
TEST_DB_NAME=$TEST_DB_NAME
TEST_DB_USER=$TEST_DB_USER
TEST_DB_PASSWORD=$pw
EMAIL_PROVIDER=log
TESTEOF
  unset pw
  info "created"
else
  info "kept"
fi
chmod 600 "$TESTENV"

say "Databases and users"
DB_PASSWORD=$(env_get "$APIENV" DB_PASSWORD)
TEST_DB_PASSWORD=$(env_get "$TESTENV" DB_PASSWORD)
[[ "$DB_PASSWORD" =~ ^[A-Za-z0-9._~-]+$ ]] || die "DB_PASSWORD in api/.env must be non-empty, letters/digits/._~- only"
[[ "$TEST_DB_PASSWORD" =~ ^[A-Za-z0-9._~-]+$ ]] || die "DB_PASSWORD in etc/test-db.env must be non-empty, letters/digits/._~- only"
# Passwords go through stdin, never the command line. ALTER keeps the users in step with the files.
{
  for pair in "$DB_NAME:$DB_USER:$DB_PASSWORD" "$TEST_DB_NAME:$TEST_DB_USER:$TEST_DB_PASSWORD"; do
    IFS=: read -r db user pass <<<"$pair"
    echo "CREATE DATABASE IF NOT EXISTS \`$db\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
    for host in 127.0.0.1 localhost; do
      echo "CREATE USER IF NOT EXISTS '$user'@'$host' IDENTIFIED BY '$pass';"
      echo "ALTER USER '$user'@'$host' IDENTIFIED BY '$pass';"
      echo "GRANT ALL PRIVILEGES ON \`$db\`.* TO '$user'@'$host';"
    done
  done
  echo "FLUSH PRIVILEGES;"
} | sql || die "creating databases/users failed"
unset DB_PASSWORD TEST_DB_PASSWORD pair pass
info "$DB_NAME ($DB_USER) and $TEST_DB_NAME ($TEST_DB_USER) ready"

say "etc/build.env"
BUILDENV="$BASE/etc/build.env"
if [ ! -f "$BUILDENV" ]; then
  cat >"$BUILDENV" <<BUILDEOF
# Production build variables for site/ (sourced by autodeploy for the build step only).
# Public values only: everything here ends up in the browser bundle.
VITE_SITE_URL=$SITE_URL
# Optional overrides of site/config/production.json (leave unset to use the committed values):
# VITE_SUPPORT_PHONE=+1XXXXXXXXXX
# VITE_GA_ID=G-XXXXXXX overrides gaMeasurementId of site/config/production.json (the CSP already
# allows the gtag.js hosts; no other analytics host is allowed).
BUILDEOF
  info "created (VITE_SITE_URL=$SITE_URL)"
else
  info "kept"
fi
chmod 600 "$BUILDENV"

# --- 10. Log rotation ------------------------------------------------------------------------
say "pm2-logrotate"
if [ -d "$PM2_HOME/modules/pm2-logrotate" ]; then
  info "already installed"
else
  pm2 install "pm2-logrotate@$PM2_LOGROTATE_VERSION" >/dev/null
  pm2 set pm2-logrotate:max_size 10M >/dev/null
  pm2 set pm2-logrotate:retain 14 >/dev/null
  pm2 set pm2-logrotate:compress true >/dev/null
  info "installed (10 MB x 14, gzip)"
fi

# --- 11. Crontab (adds this project's three lines, keeps every other line) ---------------------
say "crontab"
# Only "no crontab for vinci" means empty: any other error of `crontab -l` must stop here, or
# `crontab -` below would replace the whole crontab (other sites' lines included) with ours.
if ! current=$(crontab -l 2>"$DL/crontab.err"); then
  grep -qi 'no crontab for' "$DL/crontab.err" || die "crontab -l failed: $(head -c 300 "$DL/crontab.err")"
  current=
fi
new=$current
for line in "$CRON_BOOT" "$CRON_DEPLOY" "$CRON_RETENTION"; do
  grep -qxF -- "$line" <<<"$current" || new=$(printf '%s\n%s' "$new" "$line")
done
if [ "$new" != "$current" ]; then
  printf '%s\n' "$current" >"$BASE/etc/crontab.bak"; chmod 600 "$BASE/etc/crontab.bak"
  printf '%s\n' "$new" | sed '/./,$!d' | crontab -
  info "added the lines missing from: $CRON_BOOT / $CRON_DEPLOY / $CRON_RETENTION (previous crontab: etc/crontab.bak)"
else
  info "already present"
fi

# --- 12. Next steps --------------------------------------------------------------------------
cat <<NEXT

== Done. Next steps (details: deploy/shared-host/README.md and deploy/README.md)

1. Repository: $REPO_URL$([ "$REPO_SSH" = 1 ] && printf '\n   GitHub Deploy Key (read-only) of mmalves-ai/keyonduty-website, if not added yet:\n     %s' "$(cat "$BASE/etc/github_deploy_key.pub" 2>/dev/null)" || printf ' (public, anonymous HTTPS: nothing to add on GitHub)')
2. First deployment (tests + build + API release + \`vinci-site publish\`; no vhost yet, so not public):
     $BASE/bin/autodeploy.sh --force
3. Apache vhost and certificate (once, in this order: apply refuses until something is published;
   add-domain needs keyonduty.com in /etc/vinci-site/zones, added once by root):
     sudo vinci-site add-domain keyonduty keyonduty.com
     sudo vinci-site add-domain keyonduty www.keyonduty.com
     sudo vinci-site add-port keyonduty 3032
     sudo vinci-site enable-module remoteip          # if not enabled yet (the body requires it)
     sudo vinci-site publish keyonduty            # serve the site/dist built by step 2
     sudo vinci-site check keyonduty < $REPO/deploy/apache/keyonduty.body.conf
     sudo vinci-site apply keyonduty < $REPO/deploy/apache/keyonduty.body.conf
     sudo vinci-site cert keyonduty
4. E-mail: api/.env has EMAIL_PROVIDER=log (nothing is sent). The SES identity keyonduty.com is
   verified in sa-east-1 (production access): set EMAIL_PROVIDER=ses, AWS_ACCESS_KEY_ID,
   AWS_SECRET_ACCESS_KEY in $APIENV, then
   . $BASE/bin/env.sh && pm2 restart kod-site-api

   . $BASE/bin/env.sh && pm2 ls      # this project's apps only
NEXT
