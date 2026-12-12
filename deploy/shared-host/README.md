# keyonduty.com on the shared server (srv1325093, 147.93.15.35)

**Status (12 Dec 2026): not yet live.** DNS `A` records already point here, the SES identity
`keyonduty.com` is verified (sa-east-1, DKIM, MAIL FROM `mail.keyonduty.com`) and Cloudflare Email
Routing receives `support@` / `privacy@`. Still to do, in order: root adds the zone (below), first
installation, Deploy Key, first deployment, Apache + certificate, SES keys in `api/.env`.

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
  etc/         700  my.cnf, github_deploy_key (+ .pub), known_hosts.github, test-db.env, build.env,
                    crontab.bak (crontab before install.sh last changed it)
  run/         700  PM2_HOME (run/pm2), MariaDB socket/pid, deploy state (run/deploy)
  logs/        700  PM2 out/err (pm2-logrotate: 10 MB x 14, gzip); autodeploy.log, boot.log,
                    mariadb.err.log, mariadb-install-db.log (autodeploy.sh: 10 MB -> <name>.1.gz)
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

Crontab of vinci (only these two lines belong to this project; the others are left alone):

```
@reboot /var/www/html/keyonduty/bin/boot.sh
* * * * * /var/www/html/keyonduty/bin/autodeploy.sh >/dev/null 2>&1
```

`boot.sh` starts the apps from `bin/ecosystem.config.cjs` in a clean environment (no `pm2 save`).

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

Once, as root: allow the zone in the helper (proof of ownership; `add-domain` refuses otherwise):

```bash
grep -qx keyonduty.com /etc/vinci-site/zones || echo keyonduty.com >> /etc/vinci-site/zones
```

Then, as vinci: `sudo vinci-site create keyonduty keyonduty` (folder `/var/www/html/keyonduty`,
owned by vinci) and:

```bash
cd /var/www/html/keyonduty
GIT_SSH_COMMAND="ssh -F /dev/null -i etc/github_deploy_key -o IdentitiesOnly=yes \
  -o UserKnownHostsFile=etc/known_hosts.github -o StrictHostKeyChecking=yes" \
  git clone git@github.com:mmalves-ai/keyonduty-website.git src     # if src/ is empty
bash src/deploy/shared-host/install.sh
bin/autodeploy.sh --force                                              # first deployment
```

`install.sh` creates the folder tree and permissions, downloads Node 24 (nodejs.org) and MariaDB
11.8 (archive.mariadb.org bintar), each checked against a checksum list whose release signature is
verified with `gpgv` against the keys pinned in `keys/` (not just a checksum from the same host),
installs PM2 locally at a pinned version (`PM2_VERSION`, `PM2_LOGROTATE_VERSION` in `install.sh`),
initialises MariaDB with unix_socket auth, starts `kod-mariadb` under the project PM2, creates both
databases and users with random passwords, writes `api/.env` (from `api/.env.example`; generated
`ENCRYPTION_KEY` and `IP_HASH_SALT`; `EMAIL_PROVIDER=log`, `AWS_REGION=sa-east-1`, the
keyonduty.com sender and inboxes), `etc/test-db.env` and `etc/build.env`
(all 600), installs pm2-logrotate and appends the two crontab lines (it stops if `crontab -l` fails
for any reason other than "no crontab", and saves the previous crontab in `etc/crontab.bak`).
Re-running it is safe: it never
regenerates an existing secret, `.env`, database or key.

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

The repository is private. The server reads it over SSH with a **read-only Deploy Key** of this
repository only (GitHub > repo Settings > Deploy keys, "Allow write access" off):
`etc/github_deploy_key` (+ `.pub`), with GitHub's host key pinned in `etc/known_hosts.github`
(ED25519 `SHA256:+DiY3wvvV6TuJJhbpZisF/zLDA0zPMSvHdkr4UvCOqU`). Nothing goes in `~/.ssh`.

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
