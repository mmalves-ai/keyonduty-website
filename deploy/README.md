# Deployment of keyonduty.com

**Status: live at https://keyonduty.com since 12 Dec 2026** (Let's Encrypt via `vinci-site cert`; SES e-mail on; push to `main` = autodeploy). The first-installation steps below are kept for a rebuild; details in
[`shared-host/README.md`](shared-host/README.md).

The public website (prerendered static pages from `site/`) and its small API (`api/`: contact
form and SMS opt-in records only) run on the shared server srv1325093 (147.93.15.35), isolated
under `/var/www/html/keyonduty` as user `vinci`. No product app or product backend is deployed
from this repository.

| Folder | What |
|---|---|
| `shared-host/` | server kit: runtime install, PM2 apps, autodeploy, manual trigger. See [`shared-host/README.md`](shared-host/README.md) |
| `shared-host/root/vinci-site` | root helper for Apache vhosts, certificates and publishing (installed by root; read-only here: keep it byte-identical to the installed helper, shared by every Vinci site) |
| `shared-host/keys/` | pinned release keys that `install.sh` uses to verify the Node.js and MariaDB downloads |
| `apache/keyonduty.body.conf` | vhost body for `sudo vinci-site apply keyonduty` |
| `apache/check_bodies.py` | proves locally that the body passes the helper's validator: `python3 -I deploy/apache/check_bodies.py` |

In short: push to GitHub `main` -> within a minute the server tests and builds the commit and, only
if everything passes, publishes the site and releases the API (with rollback). The repository is
**public**, so the server reads it anonymously over HTTPS: no deploy key, token or credential on
the server or on GitHub.

| Item | Value |
|---|---|
| Domains | `keyonduty.com` (canonical), `www.keyonduty.com` (301) |
| Site name (root helper) | `keyonduty`, folder `/var/www/html/keyonduty` |
| API | PM2 `kod-site-api`, 127.0.0.1:3032, proxied at `/api/` |
| Database | PM2 `kod-mariadb`, MariaDB 11.8 on 127.0.0.1:3432; dbs `kod_site`, `kod_site_test` |
| Repository | `https://github.com/mmalves-ai/keyonduty-website.git` (public, anonymous HTTPS), branch `main` |
| Neighbours never touched | `/var/www/html/leadtocall` (3021/3421, `l2c-mariadb`, `l2c-site-api`), `/var/www/html/vinciintelligence` (3027/3427, `vi-mariadb`, `corporate-api`) |

## What is already in place

- **Folder**: `/var/www/html/keyonduty` exists, owned by `vinci`.
- **Root helper zone**: `keyonduty.com` is in `/etc/vinci-site/zones` (added by root), so
  `vinci-site add-domain` accepts `keyonduty.com` and `www.keyonduty.com`.
- **DNS**: `A` records of `keyonduty.com` and `www.keyonduty.com` point to 147.93.15.35, so
  `sudo vinci-site cert keyonduty` can validate.
- **Inbound e-mail**: Cloudflare Email Routing (MX records present) forwards
  `support@keyonduty.com` and `privacy@keyonduty.com` to the owner's inbox. These addresses
  appear on the site, in the legal pages and in the API's `CONTACT_INBOX` / `PRIVACY_INBOX`.
- **Outbound e-mail**: the Amazon SES identity `keyonduty.com` is verified in **sa-east-1**
  (production access, DKIM, custom MAIL FROM domain `mail.keyonduty.com`). The API sends as
  `KeyOnDuty <no-reply@keyonduty.com>`.
- **Repository**: public on GitHub; nothing to configure there for the server to read it. The
  server deploys only what is on `main`: push it before step 2.

## First installation (as `vinci`, in this order)

```bash
sudo vinci-site create keyonduty keyonduty         # 1. register the site (keeps the existing folder)
cd /var/www/html/keyonduty                          # 2. clone main anonymously over HTTPS
GIT_CONFIG_GLOBAL=/dev/null GIT_TERMINAL_PROMPT=0 git -c credential.helper= -c core.hooksPath=/dev/null \
  clone https://github.com/mmalves-ai/keyonduty-website.git src
bash src/deploy/shared-host/install.sh              # 3. runtime, MariaDB, .env files, crontab
bin/autodeploy.sh --force                           # 4. tests + build + API release + publish
sudo vinci-site add-domain keyonduty keyonduty.com       # 5. canonical domain
sudo vinci-site add-domain keyonduty www.keyonduty.com   #    301 to the canonical
sudo vinci-site add-port keyonduty 3032                  # 6. the API port the vhost proxies to
sudo vinci-site publish keyonduty                        # 7. (again) serve the current site/dist
sudo vinci-site check keyonduty < src/deploy/apache/keyonduty.body.conf   # 8. validate, then
sudo vinci-site apply keyonduty < src/deploy/apache/keyonduty.body.conf   #    enable the vhosts
sudo vinci-site cert keyonduty                           # 9. Let's Encrypt (re-applies the vhosts)
```

10. **E-mail on**: in `/var/www/html/keyonduty/api/.env` set `EMAIL_PROVIDER=ses`,
    `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` (`AWS_REGION=sa-east-1` is already there; an IAM
    user allowed only `ses:SendEmail` on the `keyonduty.com` identity, plus `ses:GetAccount` for
    `npm run ses:check`), then `. bin/env.sh && pm2 restart kod-site-api`. Until then
    `EMAIL_PROVIDER=log`: contact messages are stored and nothing is sent.

From then on, every push to `main` is deployed within a minute. Details of each step, checks and
troubleshooting: [`shared-host/README.md`](shared-host/README.md), "First installation".

The body uses `RemoteIPHeader` (no `<IfModule>`); `mod_remoteip` is normally already enabled for
the sibling sites. If `check` or `apply` fails on it, run `sudo vinci-site enable-module remoteip`
once and repeat step 8.

**U.S. support phone.** `supportPhone` in `site/config/production.json` (+17867334236 since
14 Dec 2026) is committed with the code, so every build has it: it appears on `/sms-terms` and
`/contact` (not in the footer). Leave `VITE_SUPPORT_PHONE` unset in `etc/build.env`; set it only
to override the config. `npm run build` warns (and fails with `REQUIRE_A2P_READY=1`) if
`/sms-terms` has no `tel:` link.

**If the repository is made private later**, switch the server to SSH with a read-only Deploy Key
*before* changing the visibility: see [`shared-host/README.md`](shared-host/README.md),
"Repository access".

Recommended DNS hygiene (not required to go live): one SPF TXT on the root domain covering every
sender, and DMARC `_dmarc.keyonduty.com` TXT starting at
`v=DMARC1; p=none; rua=mailto:privacy@keyonduty.com`, tightened later.
