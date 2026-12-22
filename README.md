# keyonduty.com: KeyOnDuty public website

The public website of **KeyOnDuty**, a Vinci Intelligence product (Vinci Intelligence LLC,
8 The Green, Suite A, Dover, DE 19901): a 24/7 maintenance line for landlords and small property
managers. Tenants call or text one number; the AI separates real emergencies from routine
requests, tells callers to dial 911 first when lives are at risk, dispatches the landlord's own
vendor and keeps landlord and tenant updated by text (starting at USD 197/month, up to 150 doors).

**Status: on sale through the product app (owner decision of 13 Dec 2026).** The site's calls to action
point to the product: "Get started" → `https://app.keyonduty.com/signup` (pricing card:
`?plan=standard`; Spanish/Portuguese pages add `lang=es` / `lang=pt`), "Log in" → `https://app.keyonduty.com/login`, and
"Try the live demo" → `https://go.keyonduty.com/#demo` (Spanish: `/es/#demo`, Portuguese: `/pt/#demo`), plus "Contact us".
This repository is still **the website only**: what the product does, how it works, who it is for,
the price, FAQ, the legal and compliance pages (Terms, Privacy, SMS Terms, Acceptable Use, SMS
opt-in, data deletion) and a Contact page, in English, Spanish (`/es`) and Brazilian Portuguese (`/pt`). Signup, checkout and the
product itself live in the app (`keyonduty-app`); this repository has no signup, checkout or
product backend of its own. The app and landing URLs are configuration (`site/config/production.json`
`appUrl` / `landingUrl`, env `VITE_APP_URL` / `VITE_LANDING_URL`).

Scope, facts and contracts: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Structure

```
site/    Vue 3 + Vite + vite-ssg: prerendered static HTML, English + /es + /pt
api/     website API (Fastify 5 + Knex + MariaDB): contact form (SMS opt-in closed: `POST /api/sms/opt-in` answers 410 since 14 Dec 2026)
shared/  plans.js (price shown = the app's Standard plan), sample/ (sample call transcript)
deploy/  apache/ (vhost body), shared-host/ (server kit, autodeploy), README.md
docs/    briefs, brand assets, image sources, ARCHITECTURE.md
```

`site/` imports `shared/` through the Vite alias `@shared`.

## Local development

Requirements: Node 24, and for the API a MariaDB. The local one is the Docker container `kod-db`
on 127.0.0.1:3432 (user `vinci_kod`, password `kod_dev_pw`, databases `vinci_kod` for development
and `vinci_kod_test` for tests), for example:

```bash
docker run -d --name kod-db -p 127.0.0.1:3432:3306 \
  -e MARIADB_ROOT_PASSWORD=kod_root_pw -e MARIADB_USER=vinci_kod -e MARIADB_PASSWORD=kod_dev_pw \
  -e MARIADB_DATABASE=vinci_kod mariadb:11.8
docker exec -i kod-db mariadb -uroot -pkod_root_pw \
  -e "CREATE DATABASE IF NOT EXISTS vinci_kod_test; GRANT ALL ON vinci_kod_test.* TO 'vinci_kod'@'%';"
```

```bash
# site
cd site
npm ci
npm run dev          # http://localhost:5173
npm test
npm run lint
npm run build        # prerendered pages in site/dist

# api
cd api
npm ci
cp .env.example .env # then point DB_* at 127.0.0.1:3432; keep EMAIL_PROVIDER=log
npm run migrate
npm run dev          # http://127.0.0.1:3032/api/health
npm test             # uses the vinci_kod_test database
npm run lint
```

## Deployment

Production: https://keyonduty.com on the shared server srv1325093 (147.93.15.35), folder
`/var/www/html/keyonduty`, API on 127.0.0.1:3032, MariaDB on 127.0.0.1:3432 (live since 12 Dec 2026; see
`deploy/README.md`). Push to `main` = live: the server reads this public repository
anonymously over HTTPS (no deploy key or token), tests and builds each new commit and publishes it
only if every gate passes. Everything about the server, the root helper, DNS and e-mail (SES) is in
[`deploy/README.md`](deploy/README.md) and [`deploy/shared-host/README.md`](deploy/shared-host/README.md).
