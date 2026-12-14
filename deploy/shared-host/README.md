# keyonduty.com on the shared server (srv1325093, 147.93.15.35)

**Status: live at https://keyonduty.com since 12 Dec 2026** (Let's Encrypt via `vinci-site cert`; SES e-mail on; push to `main` = autodeploy). Done once: the folder `/var/www/html/keyonduty` exists
(owned by `vinci`), root added the zone `keyonduty.com` to the helper, DNS `A` records point here,
the SES identity `keyonduty.com` is verified (sa-east-1, production access, DKIM, MAIL FROM
`mail.keyonduty.com`) and Cloudflare Email Routing (MX) receives `support@` / `privacy@`.

The server hosts other sites, among them leadtocall60.com (folder `/var/www/html/leadtocall`,
ports 3021/3421, PM2 apps `l2c-*`, variables `L2C_*`) and vinci-intelligence.com (folder
`/var/www/html/vinciintelligence`, ports 3027/3427, variables `VI_*`), each with its own PM2 and
crontab lines. This project never touches any of them: it lives in its own folder, owned by user
`vinci`, with its own Node, MariaDB and PM2 (its own `PM2_HOME`, socket, lock and crontab lines,
all under `/var/www/html/keyonduty`), and shares only Apache (through the root helper
`vinci-site`). All shell variables are prefixed `KOD_`.

```
/var/www/html/keyonduty/          (755)
  site/dist/   755  build output; Apache serves the root-owned copy made by `vinci-site publish`
  api/         700  website API (contact form, SMS opt-in records) + api/.env (600)
  shared/      700  shared/ of the repo (plans, sample data), imported by the API at runtime
  runtime/     700  node (v24), mariadb (11.8), pm2: nothing global is used
  data/        700  MariaDB datadir
  etc/         700  my.cnf, test-db.env, build.env, crontab.bak (crontab before install.sh last
                    changed it); only if switched to SSH: repo-url, github_deploy_key (+ .pub),
                    known_hosts.github
  run/         700  PM2_HOME (run/pm2), MariaDB socket/pid, deploy state (run/deploy)
  logs/        700  PM2 out/err (pm2-logrotate: 10 MB x 14, gzip); autodeploy.log, boot.log,
                    mariadb.err.log, mariadb-install-db.log, retention.log (autodeploy.sh: 10 MB -> <name>.1.gz)
  bin/         700  env.sh, ecosystem.config.cjs, boot.sh, autodeploy.sh, notify.mjs, install.sh
  src/         700  clone of the repository used for tests and builds (autodeploy)
  tmp/         700  TMPDIR of every command of this project
```

Private folders are 700: permissions are what keeps `www-data` out of them. Never chmod them open.

| Service | Address | Supervisor |
|---|---|---|
| `kod-site-api` (website API) | 127.0.0.1:3032 | project PM2 |
| `kod-mariadb` (MariaDB 11.8) | 127.0.0.1:3432 + unix socket `run/mariadb.sock` | project PM2 |

Databases: `kod_site` (user `kod_site`, password in `api/.env`) and `kod_site_test` (user
`kod_site_test`, password in `etc/test-db.env`, used only by the autodeploy test gate).
OS user `vinci` reaches MariaDB as admin through unix_socket (no password exists).

Crontab of vinci (only these three lines belong to this project; the others are left alone):

```
@reboot /var/www/html/keyonduty/bin/boot.sh
* * * * * /var/www/html/keyonduty/bin/autodeploy.sh >/dev/null 2>&1
17 4 * * * /bin/bash -c '. /var/www/html/keyonduty/bin/env.sh && cd "$KOD_BASE/api" && date -u && exec flock -n "$KOD_BASE/run/retention.lock" node scripts/retention.js' >>/var/www/html/keyonduty/logs/retention.log 2>&1
```

`boot.sh` starts the apps from `bin/ecosystem.config.cjs` in a clean environment (no `pm2 save`).
The daily line (04:17 server time) is the retention job that enforces the periods stated in the
Privacy Policy: it deletes contact messages older than `RETENTION_CONTACT_MONTHS` (24) and SMS
consent records revoked more than `RETENTION_SMS_CONSENT_YEARS` (5) years ago (`api/.env`); output
goes to `logs/retention.log` (rotated by `autodeploy.sh`).

## Files of this kit

| File | Installed as | Purpose |
|---|---|---|
| `env.sh` | `bin/env.sh` | project PATH, PM2_HOME, caches, TMPDIR; alias `kod-sql` |
| `my.cnf` | `etc/my.cnf` | MariaDB config (never applied automatically) |
| `ecosystem.config.cjs` | `bin/` | PM2 apps `kod-mariadb`, `kod-site-api` |
| `boot.sh` | `bin/` | `@reboot` start |
| `autodeploy.sh` | `bin/` | continuous deployment from GitHub `main` |
| `notify.mjs` | `bin/` | deploy failure e-mails to `CONTACT_INBOX` via SES (needs `EMAIL_PROVIDER=ses`) |
| `install.sh` | `bin/` | idempotent bootstrap |
| `deploy.sh` | (your machine) | manual trigger / status over SSH |
| `keys/*.asc` | (read by `install.sh`) | pinned release keys: Node.js active releasers, MariaDB Signing Key |
| `root/vinci-site` | `/usr/local/sbin/vinci-site` | root helper, installed by root; shared by all Vinci sites |

## First installation (as vinci)

Already in place: `/var/www/html/keyonduty` (owned by `vinci`), `keyonduty.com` in
`/etc/vinci-site/zones`, DNS `A` records to 147.93.15.35, Cloudflare MX, SES identity verified
with production access, and `main` pushed to the public GitHub repository. Then, as `vinci`:

```bash
# 1. Register the site with the root helper (accepts the existing folder owned by vinci).
sudo vinci-site create keyonduty keyonduty

# 2. Clone main anonymously over HTTPS (public repository: no key, no token, no prompt).
cd /var/www/html/keyonduty
GIT_CONFIG_GLOBAL=/dev/null GIT_TERMINAL_PROMPT=0 git -c credential.helper= -c core.hooksPath=/dev/null \
  clone https://github.com/mmalves-ai/keyonduty-website.git src

# 3. Bootstrap: folder tree, Node 24, MariaDB 11.8, PM2, databases, api/.env, crontab lines.
bash src/deploy/shared-host/install.sh

# 4. First deployment: site tests + build, API tests, API release (migrations on the empty
#    database, health check) and `vinci-site publish keyonduty` (the site is registered since step
#    1; no vhost yet, so nothing is public). Expect "result":"ok".
bin/autodeploy.sh --force
cat run/deploy/status.json; tail -n 20 logs/autodeploy.log

# 5. Domains (first = canonical, www 301s to it) and 6. the API port the vhost proxies to.
sudo vinci-site add-domain keyonduty keyonduty.com
sudo vinci-site add-domain keyonduty www.keyonduty.com
sudo vinci-site add-port keyonduty 3032

# 7. Publish the current site/dist (already done by step 4; harmless, and confirms it).
sudo vinci-site publish keyonduty

# 8. Validate, then apply the vhost body (apply refuses until something is published).
sudo vinci-site check keyonduty < src/deploy/apache/keyonduty.body.conf
sudo vinci-site apply keyonduty < src/deploy/apache/keyonduty.body.conf

# 9. Certificate (Let's Encrypt; DNS already points here), then check.
sudo vinci-site cert keyonduty
sudo vinci-site show keyonduty
curl -sI https://keyonduty.com/ | head -n1; curl -s https://keyonduty.com/api/health
```

10. **SES keys**: put them in `api/.env` and restart the API (see "E-mail" below):
    `EMAIL_PROVIDER=ses`, `AWS_ACCESS_KEY_ID=...`, `AWS_SECRET_ACCESS_KEY=...`, then
    `(cd api && npm run ses:check)` and `pm2 restart kod-site-api`; `/api/health` then shows
    `"email":"ses"`.

Notes:

- install.sh appends the three crontab lines at its very end, so the every-minute run may start the
  first deployment before step 4; `--force` then waits for it (lock) and deploys again. Harmless.
- If `check`/`apply` fails on `RemoteIPHeader`, `mod_remoteip` is not enabled yet: run
  `sudo vinci-site enable-module remoteip` once and repeat step 8.
- If step 4 fails, `run/deploy/last-run.log` has the full output; fix, push, or re-run `--force`.

`install.sh` creates the folder tree and permissions, downloads Node 24 (nodejs.org) and MariaDB
11.8 (archive.mariadb.org bintar), each checked against a checksum list whose release signature is
verified with `gpgv` against the keys pinned in `keys/` (not just a checksum from the same host),
installs PM2 locally at a pinned version (`PM2_VERSION`, `PM2_LOGROTATE_VERSION` in `install.sh`),
initialises MariaDB with unix_socket auth, starts `kod-mariadb` under the project PM2, creates both
databases and users with random passwords, writes `api/.env` (from `api/.env.example`; generated
`ENCRYPTION_KEY` and `IP_HASH_SALT`; `EMAIL_PROVIDER=log`, `AWS_REGION=sa-east-1`, the
keyonduty.com sender and inboxes), `etc/test-db.env` and `etc/build.env`
(all 600), installs pm2-logrotate and appends the three crontab lines (it stops if `crontab -l` fails
for any reason other than "no crontab", and saves the previous crontab in `etc/crontab.bak`).
Nothing is installed globally and no shell variable is shared with the other sites. Re-running it
is safe: it never regenerates an existing secret, `.env`, database or key.

## Day to day (as vinci)

```bash
. /var/www/html/keyonduty/bin/env.sh   # always first: project node/pm2/mariadb on PATH
pm2 ls                                   # only this project's apps
pm2 logs kod-site-api
kod-sql kod_site                         # MariaDB shell (unix_socket auth)
curl -s http://127.0.0.1:3032/api/health
```

Never run the global `/usr/local/bin/pm2`, `sudo pm2`, or anything in
`/var/www/html/leadtocall` or `/var/www/html/vinciintelligence` for this project. After editing `api/.env`:
`pm2 restart kod-site-api` (without `--update-env`, so nothing from your shell leaks in).

## Continuous deployment: push to main = live

### Repository access

The repository is **public**: the server reads
`https://github.com/mmalves-ai/keyonduty-website.git` anonymously over HTTPS, with
`GIT_TERMINAL_PROMPT=0`, no credential helper (`-c credential.helper=`), no user or system git
config, `core.hooksPath=/dev/null` and timeouts. There is no deploy key, token or password
anywhere.

If the repository is made **private** later, switch the server to SSH with a read-only Deploy Key
*before* changing the visibility (otherwise deployments stop with "cannot read main" until then):

```bash
cd /var/www/html/keyonduty
KOD_REPO_URL=git@github.com:mmalves-ai/keyonduty-website.git bash bin/install.sh
#   writes etc/repo-url (read by autodeploy.sh), generates etc/github_deploy_key (+ .pub) and pins
#   GitHub's host key in etc/known_hosts.github (ED25519 SHA256:+DiY3wvvV6TuJJhbpZisF/zLDA0zPMSvHdkr4UvCOqU)
cat etc/github_deploy_key.pub   # GitHub > repo Settings > Deploy keys, "Allow write access" off
bin/autodeploy.sh --force       # proves the SSH read works; then make the repository private
```

Nothing goes in `~/.ssh`. To go back to anonymous HTTPS:
`KOD_REPO_URL=https://github.com/mmalves-ai/keyonduty-website.git bash bin/install.sh` (or delete
`etc/repo-url`). `deploy.sh status` shows which URL the server uses.

### What each run does

`bin/autodeploy.sh` runs every minute (clean `env -i` environment, `flock`, one `git ls-remote`
while `main` has not moved). When `main` has a new commit it:

1. checks out the commit in `src/` and sees what changed since the deployed one: `site/` or
   `shared/` -> site; `api/` or `shared/` -> API; `deploy/shared-host/` -> server files
   (`deploy/apache/` changes are only logged: apply them by hand, see below);
2. gates: site `npm ci` + tests + build (only the build sources `etc/build.env`, public `VITE_*`
   values), API tests on `kod_site_test` (`etc/test-db.env`, never production's `.env`);
3. API: stages `api/` and `shared/` with production `node_modules` in `run/deploy/*.next`,
   snapshots the live ones to `run/deploy/*.prev`, swaps in, runs `npm run migrate`, restarts
   `kod-site-api`, checks `http://127.0.0.1:3032/api/health`; if not ok, restores the snapshot
   (migrations stay applied);
4. site: `rsync --delay-updates` into `site/dist`, then `sudo -n vinci-site publish keyonduty`.
   Before the site is registered with the helper, the build only waits in `site/dist`
   (`run/deploy/site-unpublished`) and is published within 5 minutes of registration, without a
   new commit. After the first successful `show`/`publish` (`run/deploy/site-registered`), a
   failing helper postpones the deploy (before anything goes live) or fails it (retried, e-mailed);
   it is never skipped silently;
5. installs changed server files into `bin/` (syntax-checked first; `autodeploy.sh` itself last;
   `my.cnf` is never applied automatically).

A failed commit stays off production and is retried after 10, 20, 30... minutes (at most every
6 h), or as soon as a newer commit lands. Environment problems (PM2 or MariaDB down, missing
`etc/*.env`) postpone the deploy without counting as an attempt. Failures, rollbacks and the first
success after a failure are e-mailed to `CONTACT_INBOX` once SES works. If a step after the API
release fails (site publish, server files), the e-mail says the new API is live and the site is
still the previous one. Builds run with nice/ionice.

```bash
cat  run/deploy/status.json            # last attempt: ok / failed / postponed
tail logs/autodeploy.log               # one block per deploy
cat  run/deploy/last-run.log           # full output of the last attempt
deploy/shared-host/deploy.sh           # (your machine) deploy main now, waits for the lock
deploy/shared-host/deploy.sh status    # (your machine) last result + pm2 ls
```

Never upload files by hand into `site/dist`, `api/` or `shared/`: the next deploy overwrites them,
and an API upload would bypass the snapshot/rollback.

## Apache and certificate: root helper `vinci-site` (as vinci, through sudo)

The helper generates the vhost headers (names, TLS, logs, DocumentRoot, folder guards, ACME, the
`www` -> canonical 301) and accepts only a validated body: `deploy/apache/keyonduty.body.conf`
(check it locally with `python3 -I deploy/apache/check_bodies.py`).

In this order (`apply` refuses until something is published; `publish` needs a built
`site/dist`, i.e. a first `bin/autodeploy.sh --force` that passed its gates):

```bash
sudo vinci-site create keyonduty keyonduty          # folder /var/www/html/keyonduty (first installation)
# optional: sudo vinci-site set-source keyonduty site/dist   (already the default)
sudo vinci-site add-domain keyonduty keyonduty.com        # first domain = canonical
sudo vinci-site add-domain keyonduty www.keyonduty.com    # 301 to the canonical
sudo vinci-site add-port keyonduty 3032
sudo vinci-site enable-module remoteip                  # once; the body needs it (no <IfModule>)
sudo vinci-site publish keyonduty                    # serve the current site/dist
sudo vinci-site check keyonduty < /var/www/html/keyonduty/src/deploy/apache/keyonduty.body.conf
sudo vinci-site apply keyonduty < /var/www/html/keyonduty/src/deploy/apache/keyonduty.body.conf
sudo vinci-site cert keyonduty                       # Let's Encrypt; DNS must point here
sudo vinci-site show keyonduty
sudo vinci-site logs keyonduty error 50
sudo vinci-site publish-rollback keyonduty           # serve the previous published copy
```

The real-client-IP block of the body (`RemoteIPHeader CF-Connecting-IP`) is deliberately not
wrapped in `<IfModule mod_remoteip.c>`: without the module every visitor would share Cloudflare's
addresses (rate limits of the forms, SMS consent records), so `apache2ctl configtest` must fail
instead.

After a change to `deploy/apache/keyonduty.body.conf`, run `check` and then `apply` again.
The autodeploy only publishes the site and the API: a body change reaches Apache only through
these two commands (the deploy log says `NOTE deploy/apache/ changed`). Run them after the
autodeploy has checked the commit out in `src/`:

```bash
python3 -I /var/www/html/keyonduty/src/deploy/apache/check_bodies.py   # local allowlist + cache rules
sudo vinci-site check keyonduty < /var/www/html/keyonduty/src/deploy/apache/keyonduty.body.conf
sudo vinci-site apply keyonduty < /var/www/html/keyonduty/src/deploy/apache/keyonduty.body.conf
curl -sI https://keyonduty.com/brand/logo-mark-v2.svg | grep -i cache-control   # immutable, 1 year
curl -sI https://keyonduty.com/favicon.ico | grep -i cache-control              # max-age=3600, must-revalidate
```

Cache policy (in the body): HTML, manifest, sitemap, robots `no-cache`; Vite's hashed `/assets/`
and the versioned brand artwork (`/brand/**/*-vN.*`, `/og/*-vN.*`) one year `immutable`;
fixed-name files (`/favicon.ico`, `/img/` photos, an unversioned file anywhere under `/brand/` or
`/og/`) one hour, then revalidated. Changed artwork therefore needs a new `-vN` file name, never
new bytes under an old one (`docs/ARCHITECTURE.md` section 5). The versioned names alone already
fix a stale logo without the Apache change: the HTML is `no-cache`, so browsers fetch the new
names at once; the body change only shortens the cache of the fixed names (`/favicon.ico`,
photos) from 7 days to 1 hour. Browsers keep favicons in a separate store as well, so an old
favicon in a tab can outlive any header until the page is reloaded.

## E-mail (Amazon SES, sa-east-1)

`install.sh` writes `MAIL_FROM="KeyOnDuty <no-reply@keyonduty.com>"`,
`CONTACT_INBOX=support@keyonduty.com`, `PRIVACY_INBOX=privacy@keyonduty.com`,
`AWS_REGION=sa-east-1` and `EMAIL_PROVIDER=log`. To turn sending on, add the SES IAM keys
(`ses:SendEmail` on the `keyonduty.com` identity; `ses:GetAccount` for the check) and switch:

```bash
. /var/www/html/keyonduty/bin/env.sh && cd /var/www/html/keyonduty
chmod 600 api/.env && $EDITOR api/.env  # EMAIL_PROVIDER=ses, AWS_ACCESS_KEY_ID=..., AWS_SECRET_ACCESS_KEY=...
(cd api && npm run ses:check)            # read-only: sandbox?, quota
(cd api && node scripts/ses-check.js --send-test support@keyonduty.com)
pm2 restart kod-site-api
```

In production with `EMAIL_PROVIDER=ses` the API refuses to start if `MAIL_FROM`, `CONTACT_INBOX`
or `PRIVACY_INBOX` is not on the `SITE_URL` domain. Deploy failure e-mails (`bin/notify.mjs`) use
the same settings.
