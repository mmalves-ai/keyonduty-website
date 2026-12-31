# keyonduty.com: website architecture (current phase)

## 0. Scope of this repository (decision of 12 Dec 2026, updated 13 Dec 2026, see §8)

This repository is the **public website of KeyOnDuty**, a Vinci Intelligence product, and nothing
else. It follows the shape of the sibling product site `leadtocall60.com`
(`/home/mmalves/workspace/vinci-intelligence/lead-to-call-website`, in production since
7 Dec 2026), from which it was cloned and adapted.

**Product status: on sale through the product app** (owner decision of 13 Dec 2026; until then
the site was "Coming soon" with "Contact us" and "Get launch alerts", both retired except Contact).
The site links to the app; it still sells nothing by itself.

- IN scope: an institutional product website (what KeyOnDuty does, how it works, who it is for,
  what it handles, the price, FAQ incl. AI disclosure, call recording and the 911 limit), the
  legal and compliance pages (Terms, Privacy, SMS Terms, Acceptable Use, SMS opt-in page, data
  deletion), a Contact page, English + Spanish (`/es`) + Brazilian Portuguese (`/pt`, `lang="pt-BR"`, hreflang `pt-BR`), **links to the product app and to the live
  demo**, and a **small website API** that only serves the website's own forms (contact messages;
  its SMS opt-in endpoint is closed (410), see §4 and §6).
- OUT of scope: the product app itself, signup, checkout, any product backend (call answering,
  numbers, triage, vendor dispatch, texts to tenants or vendors). Do not build or stub any of it
  here: the site **links** to the app (`keyonduty-app`, https://app.keyonduty.com) and to its
  landing (https://go.keyonduty.com).
- CTAs (all URLs from config, never hard-coded in components or copy: `appUrl` / `landingUrl` in
  `site/config/production.json`, env `VITE_APP_URL` / `VITE_LANDING_URL`; helpers `signupUrl`,
  `loginUrl`, `demoUrl`, `appLinks` in `site/site.config.js`, component `AppLink.vue`, copy
  placeholders `{signupUrl}`, `{loginUrl}`, `{demoUrl}`):
  - **"Get started"** / "Comenzar" → `{appUrl}/signup` (header button, hero, closing band, footer);
    the pricing card → `{appUrl}/signup?plan=standard`. The app's signup contract: `plan=standard|pro`
    (anything else opens as Standard) and `lang=es` / `lang=pt` from Spanish / Portuguese pages (English adds nothing).
  - **"Log in"** / "Iniciar sesión" → `{appUrl}/login` (`?lang=es` on `/es` pages, `?lang=pt` on `/pt` pages): header nav,
    hero line "Already a customer?", footer, FAQ.
  - **"Try the live demo"** / "Pruebe la demo en vivo" → `{landingUrl}/#demo` (`{landingUrl}/es/#demo`
    on `/es` pages, `{landingUrl}/pt/#demo` on `/pt` pages): the landing's "Be the tenant. We'll call you." section.
  - **"Contact us"** → `/contact` (nav, closing band, FAQ).
  The post-build gate (`scripts/check-dist.mjs`) fails when an app or demo link is in the other
  language, when a home page lacks the signup, login or demo link, or when a retired
  `/notify?product=keyonduty` launch-alert link is left.

Why the legal pages matter now: Meta (ads landing review, Business Verification: public Privacy,
Terms and data-deletion URLs), Twilio A2P 10DLC (Privacy with the exact mobile-data paragraph,
SMS Terms, public opt-in page that shows the app's unchecked checkbox, all live before the campaign is
submitted) and Stripe account activation (terms, refund policy, prices, contact) review this site.

## 1. Canonical product facts (source: `docs/website (v1.5).md`, Part B4.1, §2, §14, Part C)

Use this wording; do not add facts. Paraphrase only for headings and short connective copy.

| Item | Value |
|---|---|
| Product | KeyOnDuty, "A Vinci Intelligence product" (link to config `vinciUrl`) |
| Legal entity | Vinci Intelligence LLC, a Delaware limited liability company, 8 The Green, Suite A, Dover, DE 19901, United States |
| Site URL | https://keyonduty.com (config `site/config/production.json`, env `SITE_URL` for the API) |
| Emails | support@keyonduty.com (contact), privacy@keyonduty.com (privacy / data deletion). Both route to the owner's inbox via Cloudflare Email Routing. Sending address: no-reply@keyonduty.com (Amazon SES, verified) |
| U.S. support line | **(786) 733-4236** (`+17867334236`, link `tel:+17867334236`), automated, 24/7, no sales, no live agent, does not receive texts (14 Dec 2026). One value: `supportPhone` in `site/config/production.json` (`VITE_SUPPORT_PHONE` overrides it at build time; leave it unset). Shown on `/sms-terms` (Support: "For help, reply HELP, e-mail ... or call ..."), on `/contact` (under the e-mail, with the 911 / tenants note) and as `telephone` in the JSON-LD Organization; **not** in the footer. The tenants page (`/tenants`) is on the product landing (`keyonduty-app`), not on this site |
| Category / audience | "24/7 maintenance line" for "Landlords and small property managers" |
| Tagline | "Your rentals' maintenance line, answered day and night by call or text." |
| Summary | "Tenants call or text one number. The AI separates real emergencies from routine requests, tells callers to dial 911 first when lives are at risk, dispatches your own vendor and keeps you and the tenant updated by text." |
| Price | from `shared/plans.js`: "Starting at USD 197/month (up to 150 doors)" = the app's **Standard** plan (`keyonduty-app/shared/constants.js` `PLANS.standard`: 197, 150 doors), monthly, no setup fee, no free trial, 14-day money-back guarantee, cancel anytime from the account. The app also sells **Pro** (USD 347/month, up to 500 doors), chosen on the signup page; the site does not list Pro. Usage is described as in the app (DECISIONS #25 of `keyonduty-app`): a monthly usage allowance shown as a % bar, with automatic or manual recharges at the price shown in the app; never "AI minutes" or SMS counts (owner decision of 14 Dec 2026). Do not invent add-ons or integrations |
| Languages | the AI, the app, e-mails and texts work in English, Spanish and Portuguese; site in English (default), Spanish `/es` and Brazilian Portuguese `/pt` |
| Status | On sale through the app (Get started → app signup). No "Coming soon" wording |

**Who it's for:** "Independent landlords and small property managers with a few units up to about
150 doors who don't have a staffed maintenance line and still get tenant calls at night, on
weekends and while traveling."

**The problem:** "Maintenance emergencies arrive by phone, at any hour. A leak nobody answers at
2 a.m. becomes a ruined unit by morning. Human answering services are expensive, and the AI
answering built into big property software only comes with the full software package."

**How it works (3 steps):**
1. "Give tenants one number. Share your KeyOnDuty number for maintenance calls and texts, or
   forward the number they already use. No software to learn."
2. "The AI sorts every request. It asks the right questions, separates emergencies (fire, gas,
   flooding, no heat) from routine repairs, and in any situation with risk to life tells the
   caller to call 911 first."
3. "Your vendor gets the job. KeyOnDuty contacts the plumber, electrician or handyman you chose
   for that kind of problem, and texts you and the tenant every update."

**What you get:**
- "A maintenance line answered 24/7 by call and text"
- "Emergency triage with a 911-first script for life-safety situations"
- "Dispatch to your own vendors, by trade"
- "Text updates to you and the tenant, plus a log of every request"
- "A phone app with notifications for every emergency"

**Good to know (always shown, verbatim, on Home or How it works AND in the FAQ/Terms where relevant):**
- "KeyOnDuty is not an emergency service. In any situation involving fire, gas or risk to life,
  the AI tells the caller to call 911."
- "The AI identifies itself as an assistant answering for your property. Calls may be recorded,
  and callers are told so."
- "Vendors are yours: KeyOnDuty contacts them, it does not supply them or guarantee their work."
- "14-day money-back guarantee. Cancel anytime from your account."

**Illustrative sample (always labelled "Sample"; from the parent site's hero):**
"Tenant call · Unit 4B · 2:14 AM" / "AI answered · Water leak under the sink · Urgent" /
"Plumber dispatched · You and the tenant were texted". A short sample transcript may extend it
(AI greets as an assistant answering for the property and mentions recording; asks unit, issue,
whether water is spreading / anyone at risk; tells the tenant how to shut the valve under the
sink only as a generic suggestion "if it's safe to do so"; says the on-call plumber is being
contacted and both tenant and owner will get texts). Placeholders like "[Your Property]". No real
people, no addresses beyond "Unit 4B". One English sample, one Spanish sample, one Portuguese sample.

## 2. Claims policy (hard rules)

- No invented customers, counts, testimonials, ratings, logos, awards, statistics, response
  times ("answers in 2 rings"), integrations, certifications or compliance badges.
- Never "free", "free trial", "try free". Use "14-day money-back guarantee".
- Never claim KeyOnDuty replaces 911, an emergency service or a property manager; never say it
  guarantees vendor work, arrival times or that damage is prevented.
- Never name competitors, other property software, Hal-AI, or former/retired product names
  (DoorLine, Bridge, CounselDesk, SubProof, ClaimLift, SubShield, I-9 Binder, CA Wage Audit).
- Never publish internal numbers (revenue, margins, CAC, counts, forecasts). The only numbers:
  USD 197/month, 150 doors, 14 days, 24/7, 911, "Unit 4B · 2:14 AM" in the sample.
- Every voice/text description must keep: the AI identifies itself as an AI assistant; calls may
  be recorded with notice to the caller.
- The site is not a lead-generation or marketing-SMS site.

## 3. Site pages (prerendered, Spanish copies under `/es/...`, Portuguese under `/pt/...`)

| Path | Page | Notes |
|---|---|---|
| `/` | Home | hero (photo `hero-night`), problem, 3 steps, what you get, what it handles (teaser), sample, price, guarantee + Good to know, compliance teaser, FAQ teaser, CTA band (Get started + Contact us + Try the live demo); hero: Get started + Try the live demo, "Already a customer? Log in" |
| `/how-it-works` | How it works | 3 steps in detail, emergency vs routine triage, 911-first, vendor dispatch, text updates, Good to know |
| `/pricing` | Pricing | one plan "Starting at USD 197/month (up to 150 doors)", What you get, billing details (monthly, no setup fee, 14-day money-back, cancel from the account), "Get started" on the card (`signup?plan=standard`), "Questions? Contact us" band |
| `/who-its-for` | Who it's for (replaces the template's `/trades`) | landlords and small PMs (few units up to about 150 doors), what it handles: emergencies (fire, gas, flooding, no heat → 911 first when life is at risk) and routine repairs, dispatched to your own plumber, electrician or handyman; request-type cards with photos `request-leak`, `request-heat`, `request-power`, `request-repair`; "A good fit if you" list |
| `/faq` | FAQ | incl. how tenants reach it (one number, call or text, or forwarding), English/Spanish/Portuguese, AI disclosure, recording notice, 911 limit, vendors are yours, what happens with routine requests, price and doors, guarantee and cancellation, how to get started (`get-started`: signup, login, live demo, contact) |
| `/contact` | Contact | contact form = the CTA; topics sales/support/privacy/partnership/other |
| `/terms`, `/privacy`, `/sms-terms`, `/sms-opt-in`, `/acceptable-use`, `/data-deletion` | Legal / compliance | see §4 |
| `/404` | Not found | English only |

Footer on every page: Terms, Privacy, SMS Terms, Acceptable Use, SMS opt-in, Data deletion,
Contact, Get started, Log in, Try the live demo, Vinci Intelligence LLC + address, support email
(no phone), "A Vinci Intelligence product". Header: nav (How it works, Pricing, FAQ,
Contact, Log in) + "Get started" button (one row from 1100px, two rows below). Cookie banner: Accept and Decline
with the same weight, GPC respected (see "Cookies, analytics and ads" below). Sitemap, robots, canonical, hreflang
en/es/pt-BR/x-default, OG image `og/og-default-v2.jpg`, JSON-LD Organization (+ Product with one Offer at
USD 197/month as the starting price, `availability: InStock` since the site links to the app's signup). Lighthouse mobile ≥ 90 (target 95+), axe zero violations.

### Cookies, analytics and ads

| Cookie | Written when | Life | Domain |
|---|---|---|---|
| `kod_consent` = `granted` / `denied` | the visitor answers the notice | 180 days | `.keyonduty.com`, shared with the product pages (host-only elsewhere) |
| `kod_cookie_choice` = `ok` / `optout` | same click | 12 months | this host |
| `kod_attr` (JSON) | the URL carries ad parameters, no GPC, not declined | 90 days | `.keyonduty.com` |

- **Rules** (`site/src/lib/consent.js`): Google Analytics is opt-out (runs until declined; `denied`
  counts as declined), the Meta Pixel is opt-in (`granted` only). GPC turns both off and the visitor
  is not asked. Without `kod_consent` the notice opens. "Your privacy choices" (footer, Privacy)
  reopens it; declining stops both at once and deletes the `_ga*` and `_fbp`/`_fbc` cookies.
- **Google Analytics 4** (`lib/analytics.js`; config `gaMeasurementId`, env `VITE_GA_ID`): gtag.js
  injected from the bundle after hydration, Consent Mode v2 with ad storage always denied, Google
  signals off, manual `page_view` per route.
- **Meta Pixel** (`lib/pixel.js`, its own chunk, requested only after acceptance; config
  `metaPixelId`, env `VITE_META_PIXEL_ID`; none in dev and tests without the env): consent revoked
  before `init`, `autoConfig` off, `disablePushState`. Events: `PageView` per route; `ViewContent`
  once per page load each, `content_name` `sample_call` (the film plays) and `pricing` (the plan card
  is on screen, home or `/pricing`); `Lead` (`content_name: contact`) for an accepted contact form
  with topic sales, partnership or other, with the `eventId` the API returned. Never form data, and
  nothing from an address with unknown query parameters or an `@`. The website has no SMS form;
  SMS data never goes to Meta.
- **Attribution** (`lib/attribution.js`): keys `utm_source utm_medium utm_campaign utm_content
  utm_term fbclid campaign_id adset_id ad_id placement` (URL aliases `mc_cid mc_asid mc_aid mc_pl`;
  unfilled `{{...}}` markers dropped). Top level of `kod_attr` = last click; `first` = the first one,
  kept once when a different click replaces it. After hydration, links to the app and the landing
  carry these parameters (`utm_*`, `fbclid`, `mc_*`); after a refusal or with GPC, only the campaign
  tags of the current visit, without `fbclid`.
- The CSP (`deploy/apache/keyonduty.body.conf`) names only the hosts these two tags need.

## 4. SMS program and legal pages

SMS program name: **"KeyOnDuty Alerts"**: account alerts sent by Vinci Intelligence LLC to the
**landlord / property manager** who opted in (new maintenance request, emergency request,
vendor dispatched / vendor update, daily summary). Separate from the **request-status texts a
tenant gets about their own maintenance request** (transactional, only about the request that
tenant made, never marketing, include the property name + "Reply STOP to opt out"), and from the
**job texts to the landlord's own vendors** (transactional, about the job they were dispatched to).
The product app sends the texts through Twilio; texts start only after the A2P campaign is
approved.

Sample messages (placeholders in brackets) for SMS Terms and the opt-in page: the app's texts, in
`smsOptIn.samples` and `legal.smsTerms` "Sample messages" of the copy files.

Keyword replies (owner, 14 Dec 2026): **Twilio** sends them (Advanced Opt-Out), one English text
each; the app does not reply to keywords. The site shows them verbatim on `/sms-opt-in` and
`/sms-terms`; the Spanish and Portuguese pages show the same English texts and say they arrive in English:
- Opt-out (CANCEL, END, OPTOUT, QUIT, REVOKE, STOP, STOPALL, UNSUBSCRIBE): "KeyOnDuty Alerts: you're unsubscribed and will get no more texts. Reply START to resubscribe."
- Opt-in (START, UNSTOP, YES): "KeyOnDuty Alerts: you're subscribed to maintenance alerts. Msg frequency varies. Msg & data rates may apply. Reply HELP for help, STOP to opt out." (YES is a Twilio keyword; the site never describes a YES step: the opt-in is only the app checkbox.)
- Help (HELP, INFO, AYUDA): "KeyOnDuty Alerts: maintenance alerts for landlords and their tenants. Help: support@keyonduty.com or (786) 733-4236. Msg & data rates may apply. Reply STOP to opt out."

Privacy paragraph (verbatim, A2P): "We do not sell, rent or share mobile phone numbers, SMS
opt-in data or consent with third parties or affiliates for marketing or promotional purposes.
Text messaging originator opt-in data and consent will not be shared with any third parties,
except service providers that deliver the messages on our behalf."

SMS Terms must include: program name, who sends it, message types, "Message frequency varies",
"Msg & data rates may apply", "Reply HELP for help, STOP to opt out" (STOP/STOPALL/UNSUBSCRIBE/
CANCEL/END/QUIT/REVOKE/OPTOUT, HELP/INFO/AYUDA, START/UNSTOP), support email and the U.S. support line, "Carriers are
not liable for delayed or undelivered messages", link to Privacy.

Opt-in (owner decision of 14 Dec 2026, SMS has a cost): landlords and property managers opt in
**only with the checkbox in the KeyOnDuty app** (onboarding "About you" and Settings > Your
profile), unchecked by default, not bundled with Terms, each person for their own number. No
website form, no confirmation text, no "reply YES" step. `/sms-opt-in` documents that flow and
shows the app's checkbox label and text verbatim (`smsOptIn.checkbox` in `site/src/content/*.json`,
copied from `keyonduty-app` `shared/i18n` `consent.smsLabel` / `consent.smsText` and
`SMS_CONSENT_TEXT_VERSION`: keep them in sync). The app stores the consent (phone, text, version,
time, IP, user agent). Spanish texts are sent in GSM-7: á, í, ó and ú lose the accent, é, ñ, ü, ¿
and ¡ stay (one SMS part holds 153 characters instead of 67); the Spanish pages say so.

Terms of Service: subscription (monthly, starting price, 14-day money-back guarantee, cancel from
the account), AI assistant disclosure and call recording notice given to callers, **not an
emergency service / 911**, the landlord's responsibilities (lawful use, tenant notice where
required, choosing and paying their own vendors, the instructions they configure, keeping vendor
contacts current, recording-consent laws), vendors are independent third parties (no supply, no
guarantee of their work), SMS section, limitation of liability, Delaware law. Clearly marked as
applying once the service launches is NOT needed; Terms are written for the service as described.
Privacy covers: website visitors, contact form, SMS consent given in the app, and (when the service runs) landlord
account data, tenant and vendor data processed on the landlord's behalf (calls, recordings,
transcripts, texts), service providers (hosting, telephony/SMS, AI, email via Amazon SES,
payments via Stripe), retention, rights (incl. CCPA-style), children, contact privacy@.

## 5. Brand

Shield identity (owner decision, Dec 2026), the same palette as the product app
(`keyonduty-app` `shared/ui/tokens.css` and `app/public/favicon.svg`). It replaced the earlier
teal tile with a white key and mint "signal" arcs.

| Token | Value | Use |
|---|---|---|
| navy-900 | `#12304a` | headings, text links, dark sections, footer, theme color |
| navy-950 | `#0c2236` | hover on navy |
| navy-50 | `#e7edf3` | soft navy surface |
| amber-500 | `#f5a524` | accent: primary buttons (navy text), step numbers, borders, accents on navy |
| amber-600 | `#dc9013` | hover of amber buttons, decorative check marks |
| amber-50 | `#fef4e2` | warm surface (hero, guarantee band, caller bubbles) |
| alert-600 | `#b42318` | "Emergency" tag in samples (text label always present) |
| gray-50 / 200 / 600 | `#f6f8fb` / `#e3e8ef` / `#4a5568` | surfaces, borders, secondary text |
| ink | `#0b1d2e` | body text |

Contrast: navy on white 13.6:1, amber on navy 6.6:1, navy on amber 6.6:1. Amber text on white is
2.0:1, so amber is never a text color on light surfaces: text and links are navy, amber goes on
backgrounds (with navy text), borders and accents.

Inter Variable self-hosted. Logo: vector artwork in `site/public/brand/` (mark = navy rounded
square with an amber shield outline around an amber key; wordmark "KeyOnDuty" in Inter Bold, one
color: navy on light backgrounds, white on dark ones; on dark backgrounds the tile is the deeper
navy #0c2236 with a faint light edge, so it does not vanish into the navy footer), PNG/WebP derivatives in `brand/opt/`, icons
and `favicon-v2.ico` in `brand/icons/` plus `/favicon.ico`, Open Graph image `og/og-default-v2.jpg`;
all generated by `docs/brand/make_logo.mjs`. Never retype the wordmark as text in the
header: use `BrandLogo.vue`.

Versioned names: every file under `brand/` and `og/` ends in `-vN` (now `-v2`, the shield identity
of Dec 2026) because Apache serves them with a one-year `immutable` cache
(`deploy/apache/keyonduty.body.conf`). Artwork never changes under the same name: a new design
bumps `BRAND_VERSION` in `make_logo.mjs`, renames every reference (`index.html`,
`manifest.webmanifest`, `BrandLogo.vue`, `usePageHead.js`, `seo/jsonld.js`, `check-dist.mjs`),
deletes the old files and refreshes `site/test/brand-assets.lock.json`
(`site/test/brand-assets.test.js` holds the sha256 of each name and fails if bytes change under
it; the build's `check-dist` fails on an unversioned file there or on a missing og:image, JSON-LD
or manifest icon). `/favicon.ico` is the one fixed name (browsers ask for it by path): it and the
photos in `/img/` are cached one hour and then revalidated. HTML, the manifest, sitemap and robots
are `no-cache`; Vite's hashed `/assets/` are immutable.

Photos (OpenAI `gpt-image-2`, see `docs/images/`), served as
`/img/<name>-{800,1600}.{avif,webp}` (3:2): `hero-night-v2`, `request-leak`, `request-heat-v2`,
`request-power`, `request-repair-v2` (`-v2` = teal/mint accents recolored to amber by
`docs/images/recolor.mjs`; `/img` is fixed-name, so a changed photo gets a new name). OG:
`/og/og-default-v2.jpg` (1200×630, JPEG: link previews skip images over ~300 KB).

## 6. Website API (api/)

Same contract as the sibling site: Fastify 5, Knex + mysql2, zod, pino (no PII in logs),
rate limits; MariaDB `kod_site` (local dev: docker `kod-db` 127.0.0.1:3432, user `vinci_kod` /
`kod_dev_pw`, dbs `vinci_kod` (dev) and `vinci_kod_test` (tests)).
- `GET /api/health` → `{ status, db, email }`.
- `POST /api/contact` → stored in `contact_messages`; notification to `CONTACT_INBOX`,
  acknowledgement to the sender (`ses` | `log`).
- `GET /api/sms/consent-text?locale=en|es` is still deployed but unused, and `POST /api/sms/opt-in`
  is **closed since 14 Dec 2026**: it answers 410 `opt_in_in_app` and stores nothing (the opt-in is
  the app checkbox). Candidates for removal.

## 7. Deployment (deploy/shared-host)

Server srv1325093 (147.93.15.35), user `vinci`, everything under `/var/www/html/keyonduty/`,
isolated like the sibling (own Node 24, MariaDB 11.8, PM2 in `runtime/`; nothing global).
Ports: API 127.0.0.1:**3032**, MariaDB 127.0.0.1:**3432** (3021-3031 are reserved for other
Vinci products; 3021/3421 leadtocall, 3027/3427 corporate). PM2 apps: `kod-mariadb`,
`kod-site-api`. Shell variables prefixed `KOD_`. Push to GitHub `main` = autodeploy (cron every
minute): site tests + build gate, API tests on the test db, API snapshot/rollback, then
`sudo -n vinci-site publish keyonduty`. The server reads the public repository anonymously over
HTTPS (`https://github.com/mmalves-ai/keyonduty-website.git`); if the repository is made private,
`KOD_REPO_URL=git@github.com:mmalves-ai/keyonduty-website.git bash bin/install.sh` switches it to
SSH with a read-only Deploy Key. Apache vhost + certificate via the root helper: site
`keyonduty`, folder `keyonduty`, domains `keyonduty.com` (canonical) + `www.keyonduty.com` (301).
Never touch `/var/www/html/leadtocall` or `/var/www/html/vinciintelligence`.

## 8. Decisions taken by the coding agent (12 Dec 2026; the owner may revise)

1. The brief handed over (`docs/website (v1.5).md`) is the corporate-site brief; keyonduty.com is
   built as the **KeyOnDuty product site** from its Part B4.1 facts, in the proven shape of
   leadtocall60.com.
2. (12 Dec) Status "Coming soon": CTAs "Contact us" and "Get launch alerts". **Superseded on
   13 Dec 2026** by the owner: the site points to the app (Get started, Log in, live demo, see §0);
   launch alerts and every "Launching soon" wording were removed (copy, plan card, FAQ, JSON-LD,
   OG image badge, now "Starting at USD 197/month").
3. Spanish `/es` is published (machine translation reviewed for meaning; legal pages carry the
   translation notice, English prevails), like the sibling site.
   Brazilian Portuguese `/pt` (22 Dec 2026): full copy, legal pages included, same notice; app
   links carry `lang=pt` and the demo goes to the landing's `/pt/` page.
4. Ports 3032/3432 (outside the reserved 3021-3031 range).
5. Logo designed as vector SVG (no final logo files exist); photos generated with `gpt-image-2`.
6. Google Analytics 4 (owner request, 12 Dec 2026): direct gtag.js, no Google Tag Manager, under the
   site's U.S. opt-out model (loads unless opted out or GPC); CSP allows only the gtag hosts (and, since item 7, the Meta Pixel hosts).
7. Meta Pixel on this site (31 Dec 2026): browser events only, after the visitor accepts; no
   Conversions API here. Visitors who accepted the earlier notice are asked again, because it said
   the site had no advertising cookies.
