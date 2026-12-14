# website.md | Vinci Intelligence corporate website (vinci-intelligence.com)

> Build brief for the AI coding agent. It describes **what to build, how to build it, and every word of copy** for the corporate website of **Vinci Intelligence LLC** at **https://vinci-intelligence.com**.
> Do not treat this file as code. Generate the code from it, in the repository layout below.

> **keyonduty.com, current state (December 14, 2026).** This file is the Vinci corporate brief kept as context; for keyonduty.com, [`ARCHITECTURE.md`](ARCHITECTURE.md) and the code prevail. Since Dec 13: U.S. support line **(786) 733-4236** (`tel:+17867334236`, one value `supportPhone` in `site/config/production.json`) on `/sms-terms` and `/contact`, not in the footer (row 16 of the open facts below is resolved for KeyOnDuty); HELP, STOP and START replies are sent by Twilio with fixed English texts shown verbatim on `/sms-opt-in` and `/sms-terms`; SMS opt-in only with the checkbox in the KeyOnDuty app (website form removed, `POST /api/sms/opt-in` answers 410); shield brand identity (navy #12304a + amber #f5a524); pricing as a monthly usage allowance (% bar, recharges at the current price), never AI minutes or SMS counts; no advance notice before price changes.

---

## v1.5 CHANGELOG (December 11, 2026). Read this first: it prevails over everything below

**Why:** the product line-up changed. Vinci now sells five AI voice and text products (plus Vinci Billing on its own early-access track). Every product answers calls and/or texts with AI, is bought online and starts working without a setup call. Each product has its **own .com domain**, and the corporate site links out to it.

**Data file:** replace `src/data/products.json` entirely with **`products (v1.4).json`** (same Drive folder). Do not merge with the old file.

### What the coding agent must change

1. **Remove four products everywhere:** ClaimLift (`claimlift`), SubShield (`subshield`), I-9 Binder (`i9-binder`) and CA Wage Audit (`ca-wage-audit`). Delete them from `products.json`, `content/{en,es,pt}.json` (`productPages.*`), the nav dropdown, footer, Home, About, Approach, Trust, Press boilerplate, claims policy, SMS Terms, sitemap, OG images and any ES/PT machine drafts. Do **not** keep them as `paused`. If any of their routes (`/products/claimlift`, `/products/subshield`, `/products/i9-binder`, `/products/ca-wage-audit`) was ever deployed, answer it with a **301 to `/products`**. Never link to getclaimlift.com, subshieldai.com, i9binder.com or cawageaudit.com.
2. **Add four products:** **KeyOnDuty** (`keyonduty`, keyonduty.com, shown first), **LexOnDuty** (`lexonduty`, lexonduty.com), **DualVoz** (`dualvoz`, dualvoz.com) and **CertOnDuty** (`certonduty`, certonduty.com). Copy in B4.1, B4.3, B4.4 and B4.5.
3. **Rewrite Lead-to-Call 60s** (`lead-to-call`, leadtocall60.com, B4.2). It no longer calls back form leads. It is now an AI receptionist that **answers the contractor's forwarded calls**. Remove every mention of Meta Lead Ads, lead forms, "we call within 60 seconds", Jobber/Housecall Pro links and follow-up call sequences. New price: starting at $197/month.
4. **Vinci Billing** is unchanged (early access, https://vincibilling.ai, no price shown). It moves to B4.6.
5. **New fields in `products.json`** (section 5.1): `domain` (text shown on the page), `url` (always `https://<domain>`), `siteOnline` (boolean), `priceNote` (short text after the price, or `null`). Behaviour in section 5.2: while `siteOnline` is `false`, the product's domain is shown as **plain text, not a link** (the product sites are not up yet, and a dead link hurts Meta and A2P reviewers). When the owner flips `siteOnline` to `true`, the card and page show a secondary link "Visit [name]" → `url` (with the UTM rules of section 5.2), even while the status is still `coming_soon`.
6. **Display order:** KeyOnDuty, Lead-to-Call 60s, LexOnDuty, DualVoz, CertOnDuty, Vinci Billing (field `order`). All five new products start as `coming_soon` with `launchLabel` "Launching soon". Never show a launch day or month.
7. **New copy** in: Home (meta, hero, hero illustration, "The problem", "What we do", products intro), Products index (meta and intro), every product page (B4), Approach (principles 1, 2 and 8), About (lead, "Why we exist", "What we build"), Trust ("Responsible AI", "Calls and texts"), Launch alerts intro (B9), Press boilerplate (B10), SMS Terms intro (B11.2b), claims policy (section 14) and Part C (items 4, 10, 17, 18). Replace the old text word for word with the text below.
8. **Unchanged:** stack, server (websites server, Apache + `dist/`), `corporate-api` on 3027 for the contact form and launch alerts only, design system, PWA, legal pages other than the SMS Terms intro, address and mailboxes. This site has **no product app, no checkout, no customer accounts**: those live on each product's own domain.
9. **Never publish internal numbers.** No revenue, profit, margins, CAC, customer or account counts, forecasts, scenarios, cash figures, "priority" labels, competitor names or former product names (DoorLine, Bridge, CounselDesk, SubProof). The only numbers allowed are the public prices in `products.json` and the product facts written in Part B.
10. Run the Definition of done (section 15) again, including the "no TODO in `dist/`" check and the status-switch unit test with the new `siteOnline` field.

### Version history
> Version 1.4, December 6, 2026: mailing address filled (8 The Green, Suite A, Dover, DE 19901); founded 2026; no founder name/photo on the site; one mailbox info@ (privacy@/press@/security@ are aliases; no-reply@ only as a sending address); Meta Business Partner wording stays neutral until the status is on Vinci's portfolio.
> Version 1.3, December 6, 2026: product "I-9 Shield" renamed I-9 Binder (product retired in v1.5).
> Version 1.2, December 6, 2026: portfolio v4 (Lead-to-Call 60s, ClaimLift, SubShield, I-9 Binder, CA Wage Audit, Vinci Billing); each product on its own .com domain.
> Version 1.1, December 6, 2026: A2P 10DLC SMS compliance (rule in section 2, `/legal/sms-terms`, SMS paragraph in the Privacy Policy, optional unchecked SMS opt-in on the contact form).
> Version 1.0, December 5, 2026.
> Source of positioning for v1.5: Vinci Intelligence Thesis v3.2.1 and Names and Domains v1.2 (Drive: Corporate/Thesis v3.2 - accepted implementation).
> Language of code, comments, docs and UI: English. All copy in Part B is final unless marked `TODO(fact)`; do not invent copy, numbers, customers, logos or testimonials.

---

## Table of contents

**Part A. Build instructions**
1. Purpose of the site
2. Hard rules (non-negotiable)
3. Mandatory stack
4. Repository layout and deployment
5. Product catalog as data (`products.json`) and the "coming soon" mechanism (ready-made v1.4 file: `products (v1.4).json` in the same Drive folder)
6. Information architecture and routes
7. Design system
8. Components
9. PWA requirements
10. Backend: `corporate-api` (contact form, launch alerts, push)
11. Analytics, SEO and consent
12. Accessibility and performance budget
13. i18n
14. Claims policy (what the site may and may not say)
15. Definition of done
16. Out of scope

**Part B. Complete site copy**
- B1. Global elements (header, footer, banners, meta)
- B2. Home
- B3. Products index
- B4. Product pages (one per product)
- B5. Approach
- B6. About
- B7. Trust & Security
- B8. Contact
- B9. Launch alerts (notify me)
- B10. Press & brand kit
- B11. Legal pages (Privacy, Terms, SMS Terms, Cookies, Accessibility)
- B12. System pages (404, offline, form states, emails)

**Part C. Launch checklist and open facts**

---

# PART A. BUILD INSTRUCTIONS

## 1. Purpose of the site

vinci-intelligence.com is the **parent-brand site**. It is not where customers buy products: each product has its own site and app (for example `vincibilling.ai`). The corporate site must:

1. Explain in five seconds what Vinci Intelligence is: a U.S. company that builds **narrow, self-serve AI products for small businesses**, each doing one job end to end.
2. Show the **product portfolio**, with each product clearly marked **Live**, **Coming soon** or **Early access**, and send visitors to the right product site.
3. Give credibility to every product site (the "A Vinci Intelligence product" endorsement in each product footer links here), and to partners, platforms (Meta, Stripe, telephony providers), banks, payment processors and press who check who is behind a product.
4. Capture two kinds of leads: **contact messages** (partners, press, support routing) and **launch alerts** for coming-soon products (email and optional Web Push).
5. Host the company-level legal pages.

Primary audiences, in order: (a) small-business owners who clicked through from a product site or ad and want to know who we are; (b) platform reviewers (Meta Business verification, Stripe, A2P 10DLC brand registration, app reviewers); (c) partners and press; (d) future hires.

Note on (b): A2P 10DLC brand vetting and Meta business verification look at the company website. The site must therefore show the **legal name, a working contact method, a privacy policy and terms**, and must be consistent with the company's registration records.

## 2. Hard rules (non-negotiable)

- **Self-serve company, no sales calls.** There is no "Book a demo" or "Talk to sales" button anywhere. CTAs are "Visit [product]", "Get notified", "Contact us". (Exception: Vinci Billing, which uses "Request early access" on its own site; the corporate site only links to it.)
- **New products launch one after another, starting with KeyOnDuty.** Adding or switching a product from "Coming soon" to "Live" must be a **data change only** (edit `products.json`, rebuild, upload `dist/`). No component or page code changes.
- **No invented facts.** No customer counts, revenue, logos, testimonials, awards, ratings, certifications or "trusted by" strips. The data model has optional `testimonials` and `metrics` arrays that render nothing when empty, and they ship empty.
- **No compliance badges** (HIPAA, SOC 2, ISO, PCI) unless a `TODO(fact)` is cleared with written evidence. See section 14.
- **Mobile first.** Most visitors arrive from Meta ads on a phone.
- **Static and fast.** Pre-rendered static HTML in `dist/`, served by Apache. Lighthouse mobile ≥ 95 performance, 100 accessibility, 100 best practices, 100 SEO.
- **PWA.** Installable, offline fallback, Web Push opt-in for launch alerts (section 9).
- **English is the default language;** Spanish and Portuguese versions follow (section 13).
- **A2P 10DLC readiness (v1.1).** Carriers review this site when Vinci registers its SMS brand and campaigns. Required, all public (no login, not "coming soon", not geo-blocked) and linked from the footer: Privacy Policy with the SMS no-sharing paragraph (B11.1), SMS Terms (B11.2b), and an opt-in form whose SMS checkbox is **unchecked by default** and separate from any other consent (B8). `corporate-api` stores each SMS consent (phone, timestamp, IP, user agent, page URL, consent-text version) in a `sms_consents` table, and honours STOP/HELP if SMS is ever sent from the corporate number. The legal name shown must match the brand registration (Vinci Intelligence LLC).

## 3. Mandatory stack

| Layer | Choice |
|---|---|
| Front end | **Vue 3 + Vite** (Composition API, `<script setup>`), Vue Router, Pinia only if needed. TypeScript optional but consistent. |
| Pre-rendering | `vite-ssg` (or an equivalent prerender step) so every route is a static HTML file in `dist/`. No Node SSR in production. |
| Styling | Plain CSS with custom properties (design tokens in section 7), or UnoCSS. No heavy UI library. |
| PWA | `vite-plugin-pwa` (Workbox), `injectManifest` strategy so the service worker can also handle `push` events. |
| Content | Copy lives in `src/content/*.json` (one file per locale) and `src/data/products.json`. Components never hard-code copy. |
| Backend | **Node.js 24** (ES modules) + **Fastify 5** (Express 5 acceptable; pick one), run by **PM2** as **`corporate-api`** on **127.0.0.1:3027**. |
| Database | **MariaDB** 10.11 LTS or 11.x, database **`vinci_corporate`**, utf8mb4 / utf8mb4_unicode_ci. Migrations with Knex, versioned. |
| Email | Transactional email adapter (SMTP or provider API). |
| Spam protection | Honeypot field + time-to-submit check + per-IP rate limit. Cloudflare Turnstile behind a feature flag (`TURNSTILE_ENABLED`). |
| Web Push | `web-push` npm package with VAPID keys from env. |

Port and name check: use **3027** for `corporate-api`. Ports 3021-3026 and 3028-3031 were assigned to other or retired products; do not reuse them. The product apps run on separate servers and are not part of this repository.

## 4. Repository layout and deployment

```
vinci-corporate/
  site/                      # Vue + Vite, pre-rendered, built to site/dist
    public/                  # favicons, icons, og images, robots.txt, brand kit zip
    src/
      content/en.json        # all copy from Part B
      content/es.json
      content/pt.json
      data/products.json     # product catalog (section 5)
      components/
      pages/
      router/
      sw.js                  # service worker (injectManifest)
      styles/tokens.css
  api/                       # Node 24 + Fastify, PM2 "corporate-api", port 3027
    src/server.js
    src/routes/contact.js
    src/routes/alerts.js
    src/routes/push.js
    src/routes/health.js
    src/services/
    src/providers/email/
    src/db/migrations/
    test/
    ecosystem.config.cjs
    .env.example
  deploy/apache/vinci-intelligence.com.conf
  deploy/README.md
```

Deployment (single Linux server, Apache):

```
/var/www/vinci-corporate/site/dist  -> https://vinci-intelligence.com/
/var/www/vinci-corporate/api        -> PM2 "corporate-api" on 127.0.0.1:3027
```

Apache virtual host:
- `DocumentRoot /var/www/vinci-corporate/site/dist`. Pre-rendered routes resolve to `route/index.html`; unknown paths return the pre-rendered `404.html` with HTTP 404 (do not SPA-fallback to `index.html` with a 200).
- Redirect `www.vinci-intelligence.com` → `vinci-intelligence.com` (301) and HTTP → HTTPS. Let's Encrypt; HSTS on (start with `max-age=31536000`, no preload until stable).
- Reverse proxy `/api/` → `http://127.0.0.1:3027/api/` (`mod_proxy`, `mod_proxy_http`), pass `X-Forwarded-*`.
- Cache: hashed assets `Cache-Control: public, max-age=31536000, immutable`; `index.html`, `sw.js`, `manifest.webmanifest` and `products.json` `no-cache`.
- Security headers: `Content-Security-Policy` (self + Meta Pixel + Turnstile domains only), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` minimal, `X-Frame-Options: DENY`.
- Compression: Brotli (or gzip) for text assets.

DNS is on Cloudflare. If the Cloudflare proxy is on, set SSL mode to Full (strict) and make sure the API reads the real client IP from `CF-Connecting-IP` for rate limiting.

`deploy/README.md` must explain: local `npm run build` in `site/`, upload of `dist/`, `npm ci && npm run migrate` in `api/`, `pm2 start ecosystem.config.cjs && pm2 save`, Apache reload, and how to switch a product to Live (section 5.3).

## 5. Product catalog as data (`products.json`) and the "coming soon" mechanism

### 5.1 Schema

```jsonc
{
  "version": "1.4",
  "updatedAt": "2026-12-11",
  "products": [
    {
      "id": "keyonduty",                    // slug, used in /products/<id>
      "name": "KeyOnDuty",
      "status": "coming_soon",              // "live" | "coming_soon" | "early_access" | "paused"
      "launchLabel": "Launching December 2026", // free text shown on coming-soon cards; never a promised day
      "order": 1,                           // display order
      "category": "24/7 maintenance line",
      "audience": "Landlords and small property managers",
      "tagline": "...",                     // from Part B4
      "summary": "...",
      "domain": "keyonduty.com",            // v1.5: shown as text on card and page
      "url": "https://keyonduty.com",       // v1.5: always https://<domain>; linked only when siteOnline is true
      "siteOnline": false,                  // v1.5: true once the product site answers at url
      "appUrl": null,                       // set only when the product is live
      "priceFrom": "$197/month",            // string, never computed
      "priceNote": "up to 150 doors",       // v1.5: optional, shown after the price; null for none
      "showPrice": true,
      "languages": ["English", "Spanish"],
      "addOns": [],                         // none in v1.5
      "icon": "phone-forward",              // icon key in the local icon set
      "accent": "#136d64",
      "testimonials": [],                   // ships empty; renders nothing when empty
      "metrics": []                         // ships empty; renders nothing when empty
    }
  ]
}
```

The **copy for each product lives in `products.json`** (fields above) plus the long product page copy in `content/<locale>.json` under `productPages.<id>`. Part B4 gives the final text for each.

### 5.2 Status rules

| Status | Card badge | Primary CTA on card and page | Behaviour |
|---|---|---|---|
| `live` | "Live" (teal) | "Visit [name]" → `url` with UTM `utm_source=vinci-intelligence&utm_medium=referral&utm_campaign=corporate` | Price shown if `showPrice`. |
| `coming_soon` | "Coming soon" (neutral) | "Get notified" → opens the launch-alert form pre-selected with this product | Shows `launchLabel`. No price unless `showPrice` is true. Shows `domain` as plain text; when `siteOnline` is `true`, also shows a secondary link "Visit [name]" → `url` with the UTM above (v1.5). |
| `early_access` | "Early access" (amber) | "Request early access" → `url` | Used for Vinci Billing. |
| `paused` | not shown | n/a | Product is hidden from lists and its page returns the 404 page; keep the JSON entry. |

Never show a specific launch day or month. Use "Launching soon" (v1.5).

Price line format: "Starting at [priceFrom]" plus " ([priceNote])" when `priceNote` is not null.

### 5.3 Switching a product to Live (must be documented in `deploy/README.md`)

1. In `products.json`: set `status` to `live`, `siteOnline` to `true`, set `appUrl`, and set `launchLabel` to `null` (`url` is already filled).
2. `npm run build` in `site/`, upload `dist/`.
3. `POST /api/admin/launch` (section 10) with the product id: sends the launch email and Web Push to everyone subscribed to that product, once (idempotent).

### 5.4 Initial catalog (v1.5, December 11, 2026)

`url` = `https://<domain>` (filled now, linked only when `siteOnline` is `true`); `appUrl` = `https://app.<domain>` (set only when the product goes live). All domains below are owned by Vinci. No `addOns`.

| order | id | name | status at build time | price line | domain | siteOnline |
|---|---|---|---|---|---|---|
| 1 | `keyonduty` | KeyOnDuty | coming_soon | Starting at $197/month (up to 150 doors) | keyonduty.com | false |
| 2 | `lead-to-call` | Lead-to-Call 60s | coming_soon | Starting at $197/month | leadtocall60.com | false |
| 3 | `lexonduty` | LexOnDuty | coming_soon | Starting at $297/month | lexonduty.com | false |
| 4 | `dualvoz` | DualVoz | coming_soon | Starting at $79/month (includes 1 hour of calls) | dualvoz.com | false |
| 5 | `certonduty` | CertOnDuty | coming_soon | Starting at $149/month (up to 50 subcontractors) | certonduty.com | false |
| 6 | `vinci-billing` | Vinci Billing | early_access | none shown (`showPrice: false`) | vincibilling.ai | true |

Languages: KeyOnDuty and Lead-to-Call 60s English + Spanish; LexOnDuty and DualVoz English + Spanish + Portuguese; CertOnDuty English; Vinci Billing English.

Display order on the site: live products first (by `order`), then early access, then coming soon. The order of launches is decided outside this site; the site only reflects `status`.

## 6. Information architecture and routes

| Route | Page | In main nav |
|---|---|---|
| `/` | Home | Logo |
| `/products` | Products index | Yes, "Products" (with a dropdown listing products and their badges on desktop) |
| `/products/:id` | Product page (one per product, generated from `products.json`) | Via Products |
| `/approach` | How we build | Yes, "Approach" |
| `/about` | About | Yes, "About" |
| `/trust` | Trust & Security | Footer |
| `/contact` | Contact | Yes, "Contact" (button style) |
| `/notify` | Launch alerts | Footer and coming-soon CTAs |
| `/press` | Press & brand kit | Footer |
| `/legal/privacy` | Privacy Policy | Footer |
| `/legal/terms` | Website Terms of Use | Footer |
| `/legal/sms-terms` | SMS Terms (A2P 10DLC) | Footer |
| `/legal/cookies` | Cookie Policy | Footer |
| `/legal/accessibility` | Accessibility Statement | Footer |
| `/es/...`, `/pt/...` | Localised routes (section 13) | Language switcher |
| `/404` | Not found | n/a |
| `/offline` | Offline fallback (served by the service worker) | n/a |

## 7. Design system

Brand family: the corporate site uses the same palette as the product sites, so endorsement feels continuous.

| Token | Value | Use |
|---|---|---|
| `--navy-900` | `#101b31` | Header on dark sections, footer, headlines on light |
| `--navy-700` | `#1d2b4a` | Secondary dark surfaces |
| `--teal-600` | `#136d64` | Primary buttons, links, "Live" badge |
| `--teal-700` | `#0f5a52` | Button hover |
| `--mint-200` | `#9ee5d3` | Accents on dark, highlights, focus ring on dark |
| `--amber-500` | `#d99a1e` | "Early access" badge only |
| `--gray-50` | `#f6f8fb` | Alternate section background |
| `--gray-200` | `#e3e8ef` | Borders |
| `--gray-600` | `#4a5568` | Body text secondary |
| `--ink` | `#0b1324` | Body text |
| `--white` | `#ffffff` | Background |

- Contrast: all text pairs must pass WCAG 2.2 AA (4.5:1 body, 3:1 large). Mint on white fails; use mint only on navy.
- Typography: **Inter** (self-hosted, variable, `font-display: swap`, subset Latin + Latin Extended for PT/ES accents), fallback `system-ui`. Scale: 48/40/32/24/20/18/16/14 px; line-height 1.5 body, 1.15 headings; max line length 68ch.
- Spacing: 4 px base grid; section padding 96 px desktop, 64 px mobile.
- Radius: 12 px cards, 999 px badges, 10 px buttons.
- Shadows: one soft elevation for cards (`0 1px 2px rgba(16,27,49,.06), 0 8px 24px rgba(16,27,49,.06)`).
- Imagery: no stock photos of people shaking hands, no robots, no glowing brains. Use (a) simple line icons (Lucide, self-hosted SVG subset), (b) abstract product "UI snippets" built in HTML/CSS (for example a call card showing "Lead received 2:14 PM · Called 2:14 PM · Booked Thu 9 AM"), clearly illustrative, and (c) a subtle voice waveform motif for the hero background (every new Vinci product answers calls or texts).
- Logo: wordmark "Vinci Intelligence" in Inter Semibold, with a small mark (stylised "V" made of two strokes, teal + mint). `TODO(fact)`: replace with the final logo files if they exist; until then generate the SVG wordmark described here and keep it in `public/brand/`.
- Motion: subtle only (fade/translate 8 px, 200 ms). Respect `prefers-reduced-motion`.
- Dark sections: hero and footer on `--navy-900` with white text; the rest of the page on white / `--gray-50`.

## 8. Components

- `SiteHeader`: logo, nav, language switcher (EN / ES / PT), "Contact" button. Sticky, shrinks on scroll. Mobile: hamburger with full-screen sheet; focus trapped; Esc closes.
- `ProductCard`: icon, name, badge, audience, tagline, price line (if allowed), CTA by status (section 5.2). Whole card is not a link; the CTA is (to keep focus order clear).
- `ProductGrid`: filters as chips ("All", "Live", "Coming soon") only when more than 6 products exist; otherwise no filters.
- `StatusBadge`: live / coming soon / early access.
- `NotifyForm`: email (required), product checkboxes (pre-selected from context), language select, consent checkbox, "Also notify me on this device" toggle (Web Push, only shown when supported and not already granted). Inline success state.
- `ContactForm`: section 10.
- `PrincipleList`: numbered principles (Approach page).
- `UiSnippet`: illustrative product mockup cards, aria-hidden with a text alternative nearby.
- `EndorsementStrip`: "Platforms we build on" with **text-only** names (Meta, Stripe). No logos unless `TODO(fact)` confirms permission and the official partner badge (Meta Business Partner badge has brand rules; use it only with the official asset and approval).
- `SiteFooter`: section B1.
- `CookieBanner`: section 11.
- `InstallPrompt`: small, dismissible "Add Vinci to your home screen" chip shown only after the second visit and only when `beforeinstallprompt` fires; never on first page view.

## 9. PWA requirements

- `manifest.webmanifest`: `name` "Vinci Intelligence", `short_name` "Vinci", `start_url` "/?source=pwa", `scope` "/", `display` "standalone", `theme_color` "#101b31", `background_color` "#ffffff", icons 192, 512 and maskable 512, plus Apple touch icon 180. `description`: "Narrow, self-serve AI products for small U.S. businesses."
- Service worker (`injectManifest`):
  - Precache the app shell, fonts, icons and all pre-rendered pages.
  - `products.json`: network-first, fallback to cache (so new launches appear immediately when online).
  - Offline fallback route `/offline` for navigations.
  - `push` event: show a notification with title, body, icon, and `data.url`; `notificationclick` opens or focuses `data.url`.
  - Update flow: when a new SW is waiting, show a small toast "A new version of this site is available. Refresh" and call `skipWaiting` on click.
- Web Push: the site requests permission **only** after an explicit user action (the toggle in `NotifyForm`), never on page load. Subscriptions are sent to `POST /api/push/subscribe` with the selected product ids.
- iOS: Web Push works only for installed PWAs (iOS 16.4+). On iOS Safari not installed, replace the toggle with the text in B9 ("On iPhone, add this site to your Home Screen first to get notifications").

## 10. Backend: `corporate-api`

Small Fastify service. All routes under `/api`, JSON, zod validation, errors as `{ "error": { "code", "message" } }`.

### 10.1 Routes

| Method | Route | Purpose |
|---|---|---|
| `POST` | `/api/contact` | Contact form submission |
| `POST` | `/api/alerts` | Subscribe an email to launch alerts (double opt-in) |
| `GET` | `/api/alerts/confirm?token=` | Confirm subscription, redirect to `/notify?confirmed=1` |
| `GET` | `/api/alerts/unsubscribe?token=` | One-click unsubscribe, redirect to `/notify?unsubscribed=1` (also supports `List-Unsubscribe-Post`) |
| `POST` | `/api/push/subscribe` | Store a Web Push subscription with product ids |
| `POST` | `/api/push/unsubscribe` | Remove a subscription |
| `GET` | `/api/push/vapid-public-key` | Public VAPID key |
| `POST` | `/api/admin/launch` | Admin only (bearer token from env `ADMIN_TOKEN`, IP allow-list optional): `{ productId }` → send launch email + push to that product's subscribers, once per product (idempotent via `launch_events`) |
| `GET` | `/api/health` | DB ping + version |

### 10.2 Contact form fields

- `name` (required, 2-80 chars)
- `email` (required, valid)
- `company` (optional, max 120)
- `topic` (required, select): "I'm a customer of a Vinci product", "Partnership or integration", "Press", "Privacy request", "Something else"
- `product` (optional select from `products.json`; shown when topic is "customer")
- `message` (required, 20-3,000 chars)
- `consent` (required checkbox, text in B8)
- hidden: `website` (honeypot), `ts` (render timestamp), `locale`, UTM fields, `page`

Behaviour:
- Reject if honeypot filled or submitted in under 3 s (return 200 with a generic success to avoid tipping off bots, but do not store or email).
- Rate limit 5 submissions per IP per hour, 20 per day.
- Store in `contact_messages`; email a notification to `CONTACT_INBOX` with topic in the subject (`[Vinci contact] Press: <name>`); send the auto-reply in B12 to the sender.
- Owner push: if `OWNER_PUSH_ENABLED=true`, send a Web Push to subscriptions flagged `is_owner=1` (the founder's devices, registered from a hidden `/admin/push` page protected by `ADMIN_TOKEN`). Body: "New contact: <topic>". No message content in the push.
- Topic "Privacy request" also sets `priority=high` and is routed to `PRIVACY_INBOX`.

### 10.3 Data model (MariaDB, `vinci_corporate`)

- `contact_messages` (id, name, email, company, topic, product_id, message, locale, utm JSON, ip_hash, user_agent, priority, status `new|handled|spam`, created_at)
- `alert_subscribers` (id, email UNIQUE, locale, confirmed_at, unsubscribed_at, confirm_token, unsubscribe_token, created_at)
- `alert_subscriptions` (subscriber_id, product_id, created_at; UNIQUE pair)
- `push_subscriptions` (id, endpoint UNIQUE, p256dh, auth, product_ids JSON, is_owner, locale, created_at, last_success_at, failures)
- `launch_events` (product_id UNIQUE, launched_at, emails_sent, pushes_sent)
- `audit_log` (actor, action, target, meta JSON, created_at)

IP addresses are stored only as a salted SHA-256 hash. Contact messages are kept 24 months, then deleted by a daily job. Unconfirmed alert subscribers are deleted after 14 days.

### 10.4 Environment (`.env.example`)

```
PORT=3027
NODE_ENV=production
DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=vinci_corporate
DB_USER=
DB_PASSWORD=
SITE_URL=https://vinci-intelligence.com
CONTACT_INBOX=info@vinci-intelligence.com
PRIVACY_INBOX=info@vinci-intelligence.com   # privacy@ is an alias of info@
MAIL_FROM="Vinci Intelligence <no-reply@vinci-intelligence.com>"
SMTP_URL=
IP_HASH_SALT=
ADMIN_TOKEN=
VAPID_PUBLIC_KEY=
VAPID_PRIVATE_KEY=
VAPID_SUBJECT=mailto:info@vinci-intelligence.com
OWNER_PUSH_ENABLED=true
TURNSTILE_ENABLED=false
TURNSTILE_SECRET=
```

PM2 `ecosystem.config.cjs`: `name: "corporate-api"`, `script: "src/server.js"`, `env: { NODE_ENV: "production", PORT: 3027 }`, `max_memory_restart: "200M"`, logs in `/var/log/vinci-corporate/`. A daily retention job runs as `corporate-api-worker` (no port) or as a node-cron task inside the API.

Email deliverability: configure SPF, DKIM and DMARC for vinci-intelligence.com on Cloudflare before go-live (list the records in `deploy/README.md`).

## 11. Analytics, SEO and consent

- **Meta Pixel** (only after consent in regions where required; default: load after "Accept" in the banner) with events: `PageView`, `ViewContent` (product page, `content_ids: [productId]`), `Lead` (contact sent), `Subscribe` (alert confirmed), and outbound `Visit` custom event when a "Visit [product]" CTA is clicked. Server-side Conversions API is optional for this site (the product sites own purchase events).
- First-party attribution: keep `utm_*` and `fbclid` in a first-party cookie (30 days) and **append them to outbound product links** so the product site keeps attribution.
- Privacy-friendly page analytics: a self-hosted, cookieless counter (for example Plausible self-hosted or a simple log-based report) is allowed without consent. `TODO(fact)`: choose one or skip.
- Cookie banner: "Accept", "Reject", "Settings". Categories: Necessary (always on), Analytics, Marketing. Respect Global Privacy Control (`Sec-GPC: 1`) as "Reject marketing".
- SEO: unique `<title>` and meta description per page (given in Part B), canonical URLs, `hreflang` for en/es/pt, `sitemap.xml` generated from routes + `products.json` (excluding paused), `robots.txt` allowing all and pointing to the sitemap.
- Structured data (JSON-LD): `Organization` on every page (name "Vinci Intelligence LLC", url, logo, `contactPoint` email, `sameAs` empty until social profiles exist), `WebSite`, and `SoftwareApplication` on live product pages (no `aggregateRating`, no `offers` unless `showPrice`).
- Open Graph / Twitter cards: 1200×630 images generated at build time per page (navy background, white headline, product name and badge).

## 12. Accessibility and performance budget

- WCAG 2.2 AA. Semantic landmarks, one `h1` per page, skip link, visible focus (2 px teal ring on light, mint on dark), labels on every input, error messages tied with `aria-describedby`, form errors announced via `aria-live`.
- Badges use text, not color alone.
- Keyboard: all menus, dialogs and the cookie banner fully operable; no focus traps except open dialogs.
- Performance: total JS on first load ≤ 90 KB gzip; LCP ≤ 2.0 s on 4G mid-range; CLS ≤ 0.05; no layout shift from fonts (use `size-adjust` fallback); images in AVIF/WebP with explicit width/height; no third-party scripts before consent except Turnstile when enabled.

## 13. i18n

- Locales: `en` (default, at `/`), `es` (at `/es/`), `pt` (at `/pt/`). Portuguese means **Brazilian Portuguese** (pt-BR).
- All strings in `src/content/{en,es,pt}.json`; product strings in `products.json` support per-locale overrides (`"tagline": { "en": "...", "es": "...", "pt": "..." }`).
- **Launch with English complete.** Generate ES and PT from the English copy in Part B, keep the meaning exact (no new claims), and mark the files `"reviewStatus": "machine-draft"`. The language switcher shows ES and PT only when the corresponding file has `"reviewStatus": "approved"` (feature flag), so unreviewed translations never go live.
- Legal pages: the English version prevails; translated versions carry the line in B11.
- Language switcher remembers the choice in `localStorage`; do not auto-redirect by browser language on the first visit (show a small suggestion bar instead: "Esta página também está disponível em português. Ver em português").

## 14. Claims policy

The site is public and is read by platform reviewers. Every statement must be true on the day it is published.

Allowed:
- What each product does and for whom (copy in Part B4).
- Prices exactly as in `products.json`, labelled "starting at" or as given.
- "Built in the United States by Vinci Intelligence LLC, a Delaware limited liability company."
- "Meta Business Partner" as plain text **only** if `TODO(fact)` confirms the partner status is held by Vinci Intelligence LLC itself (not only by Hal-AI). Until confirmed, the copy uses "We build on Meta's business platform" (see B2 and B6).

Not allowed:
- Customer numbers, revenue, growth rates, logos, testimonials, reviews, star ratings, awards.
- "HIPAA compliant", "SOC 2", "bank-level security", "guaranteed", "audit-proof", "zero denials", "pass guaranteed", "24/7 human support".
- Any statement that a product is live when its status is `coming_soon`.
- (v1.5) Internal business numbers: revenue, profit, margins, acquisition cost, account counts, forecasts or scenarios. Competitor names. Former product names (DoorLine, Bridge, CounselDesk, SubProof) and retired products (ClaimLift, SubShield, I-9 Binder, CA Wage Audit).
- Naming Hal-AI as a partner or owner of the technology. The license agreement between Hal-AI and Vinci Intelligence is pending, and the business plan says partner relationships must not be represented before they are documented. The About page describes the team's experience without naming Hal-AI. A config flag `showEngineeringPartner` (default `false`) can render the optional partner paragraph in B6 once the agreement is signed.
- Statements that a product replaces 911, an emergency service, a lawyer, a certified interpreter or an insurance professional. Required limits (always shown in "Good to know"): KeyOnDuty is not an emergency service and tells callers to call 911 when lives are at risk; LexOnDuty is not a law firm, gives no legal advice and creates no attorney-client relationship; DualVoz and LexOnDuty translation is AI, not a certified interpreter; CertOnDuty is not an insurance agency or broker.
- (v1.5) Every voice product page must say that the AI identifies itself as an AI assistant and that calls may be recorded with notice to the caller.

## 15. Definition of done

- All pages in section 6 render pre-rendered HTML with the exact copy from Part B (English).
- Switching a product status in `products.json` updates Home, Products index, product page, nav dropdown, sitemap and Notify form after a rebuild, with no code change. Covered by a unit test that renders each status.
- Contact form and launch alerts work end to end (DB rows, emails, double opt-in, unsubscribe, rate limit, honeypot), with integration tests (`node:test` or Vitest + supertest) and `npm test` green.
- `POST /api/admin/launch` is idempotent (test).
- PWA: installable on Android Chrome and iOS Safari; offline page works; Web Push received on Android Chrome and on an installed iOS PWA.
- Lighthouse mobile targets met on Home, Products and one product page (attach reports in `deploy/lighthouse/`).
- axe-core: zero violations on every page.
- No `TODO(copy)` left; every remaining `TODO(fact)` listed in Part C and rendered as a neutral fallback (never as visible "TODO" text in production; build fails if the string "TODO" appears in `dist/`).
- ESLint + Prettier clean; no secrets in the repo; structured JSON logs (pino) without PII (mask emails).

## 16. Out of scope

- Product signup, checkout or customer accounts (they live on each product's own site/app at its own domain). No product app, phone system or database of product data is built in this repository.
- A blog or CMS (can be added later as Markdown files rendered at build time).
- Careers page (add later).
- WhatsApp chat widgets or any WhatsApp marketing to U.S. numbers.
- Chatbots on the corporate site.

---

# PART B. COMPLETE SITE COPY (ENGLISH)

Conventions: `H1`, `H2`, `H3` are heading levels. `[Button]` is a button or link label. `→` shows the link target. Copy between quotes is literal.

## B1. Global elements

### Header
- Logo: "Vinci Intelligence" → `/`
- Nav: "Products" · "Approach" · "About" · [Contact] → `/contact`
- Products dropdown title: "Our products"; dropdown footer link: "See all products" → `/products`
- Language switcher labels: "English" · "Español" · "Português"

### Footer
Column 1 (brand):
- Wordmark
- "Narrow, self-serve AI products for small U.S. businesses."
- "Vinci Intelligence LLC, a Delaware limited liability company."
- "Vinci Intelligence LLC · 8 The Green, Suite A, Dover, DE 19901" (mailing address)
- "info@vinci-intelligence.com"

Column 2 "Products": one link per non-paused product, with its badge in small text.

Column 3 "Company": "Approach" · "About" · "Trust & Security" · "Press & brand kit" · "Contact"

Column 4 "Stay informed": "Get an email when a new Vinci product launches." [Get notified] → `/notify`

Bottom bar:
- "© 2026 Vinci Intelligence LLC. All rights reserved." (year computed at build time)
- "Privacy" · "Terms" · "Cookies" · "Accessibility" · "Cookie settings" (reopens the banner)
- Small print: "Product names are trademarks or pending trademarks of Vinci Intelligence LLC. Meta, Facebook and Instagram are trademarks of Meta Platforms, Inc. Stripe is a trademark of Stripe, Inc. Other names belong to their owners." `TODO(fact)`: drop "or pending trademarks" wording if no filings exist; keep "trademarks of their owners" sentence.

### Cookie banner
- Title: "Cookies on this site"
- Body: "We use necessary cookies to run this site. With your permission we also use analytics and marketing cookies, including the Meta Pixel, to understand visits and measure our ads. You can change your choice at any time."
- Buttons: [Accept all] · [Reject non-essential] · [Settings]
- Settings dialog: "Necessary: always on. Needed for security, language choice and remembering your cookie choice." / "Analytics: helps us count visits and see which pages are useful." / "Marketing: lets Meta measure the ads that brought you here." [Save choices]

### Launch toast (shown site-wide for 7 days after a product switches to Live; driven by `products.json` field `liveSince`)
- "[Product name] is now live." [Take a look] → product url

### Update toast (PWA)
- "A new version of this site is available." [Refresh]

### Install chip (PWA)
- "Add Vinci to your home screen to hear about new launches." [Install] [Not now]

## B2. Home (`/`)

Meta title: "Vinci Intelligence | AI that does one job for small businesses"
Meta description: "Vinci Intelligence builds self-serve AI products that answer calls and texts for small U.S. businesses: a 24/7 maintenance line for landlords, an AI receptionist for contractors, a bilingual phone system for law firms, a live-translation phone number and subcontractor insurance tracking."

### Hero (navy background, waveform motif)
- Eyebrow: "AI products for small businesses"
- H1: "AI that does one job, completely."
- Subhead: "Vinci Intelligence builds small, focused AI products that answer the phone and text for the businesses big software leaves behind: landlords, contractors, small law firms and the owners who run their business in Spanish or Portuguese. Each product is bought online, starts working in minutes (most need only call forwarding) and runs from your phone."
- [See our products] → `/products` · [Get launch alerts] → `/notify` (secondary)
- Small line under buttons: "No sales calls. No setup fees. Cancel online."

Hero visual (`UiSnippet`, illustrative): a phone card showing:
"Tenant call · Unit 4B · 2:14 AM"
"AI answered · Water leak under the sink · Urgent"
"Plumber dispatched · You and the tenant were texted"
Caption (visually hidden for screen readers as the alt text): "Illustration of a tenant's night-time call being answered, sorted and dispatched automatically."

### Section: The problem
- H2: "Small businesses lose money in the gaps between their tools."
- Intro: "Not because they lack software. Because the software they can buy is built in English, for bigger teams, and needs someone to set it up and answer the phone."
- Four short items (icon + title + one line):
  1. "The emergency call at 2 a.m." "A tenant's pipe bursts at night. If nobody answers, a small leak becomes a ruined unit."
  2. "The call you couldn't pick up." "A customer calls while you're on a roof, gets voicemail and calls the next business."
  3. "The client lost in translation." "You do great work, but the client speaks English and you think in Spanish or Portuguese."
  4. "The certificate nobody checked." "A subcontractor's insurance lapsed, and the premium audit sends you the bill."

### Section: What we do
- H2: "One product per problem. Each one finishes the job."
- Body: "We don't sell a platform you have to configure. Every Vinci product solves one specific, measurable problem from start to finish, and tells you what it did."
- Three columns:
  - "Buy it online" "Pick a plan and pay by card. No demo, no contract call."
  - "Working in minutes" "Most products only need you to forward your business number. A test call shows it working before your customers call."
  - "Run it from your phone" "Every product installs on your phone's home screen and notifies you when something needs you."

### Section: Products (renders `ProductGrid` with all non-paused products)
- H2: "Our products"
- Intro: "Our new products are launching one after another. Products marked Coming soon are not yet available; get an alert and we will tell you the day they are."
- [See all products] → `/products`

### Section: Languages
- H2: "Built for the language you think in."
- Body: "Many of our customers run their business in Spanish or Portuguese and serve customers in English. Our products speak with your customers in their language and report back to you in yours."
- Three chips: "English" · "Español" · "Português"
- Small print: "Language support varies by product; each product page lists its languages."

### Section: Principles (teaser for Approach)
- H2: "How we build"
- Four items:
  1. "Narrow on purpose." "A product that does one thing well beats a suite you never finish setting up."
  2. "Self-serve, always." "If a product needs us on a call to work, we haven't finished building it."
  3. "Honest about AI." "Our agents say they are AI assistants, hand off to a person when they should, and never promise what the business didn't approve."
  4. "Your data stays yours." "We use your data to run your service. We don't sell it."
- [Read our approach] → `/approach`

### Section: Final CTA (navy band)
- H2: "Be first to try what we launch next."
- Body: "One email when a product launches. No newsletters, no spam."
- Inline `NotifyForm` (compact: email + [Get notified]; product preferences on the confirmation page)

## B3. Products index (`/products`)

Meta title: "Products | Vinci Intelligence"
Meta description: "Self-serve AI products for landlords, home-service contractors, small law firms, Spanish- and Portuguese-speaking business owners, general contractors and independent medical practices."

- H1: "Our products"
- Intro: "Each Vinci product does one job for one kind of business, and most of them answer your calls and texts with AI. Every product has its own site, where you can start online once it launches. Coming-soon products are being finished; get an alert and we'll email you on launch day."
- `ProductGrid` (all non-paused)
- Under the grid, H2: "Don't see your problem here?"
- Body: "We pick what to build next from what small businesses tell us. If something costs your business time or money every week, tell us about it."
- [Tell us] → `/contact?topic=other`

## B4. Product pages (`/products/:id`)

Template for every product page:
1. Breadcrumb: "Products / [Name]"
2. Badge + H1 (name) + tagline (H1 subtitle)
3. CTA by status (5.2) + price line (if allowed) + languages line: "Works in: [languages]" + domain line: "[domain]" (plain text, or a link when `siteOnline` is `true`)
4. "Who it's for" (paragraph)
5. "The problem" (paragraph)
6. "How it works" (3 numbered steps)
7. "What you get" (bullet list)
8. "Good to know" (limits and disclaimers, always shown)
9. Coming-soon block (only when `coming_soon`): H2 "Launching soon", body "We're finishing [Name] now. Leave your email and we'll tell you the day it goes live.", inline `NotifyForm` pre-selected.
10. Related products (2 cards, same audience first)
11. Footer endorsement: "[Name] is a product of Vinci Intelligence LLC."

Meta title pattern: "[Name] | [short tagline] | Vinci Intelligence". Meta description: the summary field.

### B4.1 KeyOnDuty (`keyonduty`)

- Category: "24/7 maintenance line" · Audience: "Landlords and small property managers"
- Tagline: "Your rentals' maintenance line, answered day and night by call or text."
- Summary (cards and meta): "Tenants call or text one number. The AI separates real emergencies from routine requests, tells callers to dial 911 first when lives are at risk, dispatches your own vendor and keeps you and the tenant updated by text."
- Price: "Starting at $197/month (up to 150 doors)"
- Languages: English, Spanish
- Domain: keyonduty.com

Who it's for: "Independent landlords and small property managers with a few units up to about 150 doors who don't have a staffed maintenance line and still get tenant calls at night, on weekends and while traveling."

The problem: "Maintenance emergencies arrive by phone, at any hour. A leak nobody answers at 2 a.m. becomes a ruined unit by morning. Human answering services are expensive, and the AI answering built into big property software only comes with the full software package."

How it works:
1. "Give tenants one number. Share your KeyOnDuty number for maintenance calls and texts, or forward the number they already use. No software to learn."
2. "The AI sorts every request. It asks the right questions, separates emergencies (fire, gas, flooding, no heat) from routine repairs, and in any situation with risk to life tells the caller to call 911 first."
3. "Your vendor gets the job. KeyOnDuty contacts the plumber, electrician or handyman you chose for that kind of problem, and texts you and the tenant every update."

What you get:
- "A maintenance line answered 24/7 by call and text"
- "Emergency triage with a 911-first script for life-safety situations"
- "Dispatch to your own vendors, by trade"
- "Text updates to you and the tenant, plus a log of every request"
- "A phone app with notifications for every emergency"

Good to know:
- "KeyOnDuty is not an emergency service. In any situation involving fire, gas or risk to life, the AI tells the caller to call 911."
- "The AI identifies itself as an assistant answering for your property. Calls may be recorded, and callers are told so."
- "Vendors are yours: KeyOnDuty contacts them, it does not supply them or guarantee their work."
- "14-day money-back guarantee. Cancel anytime from your account."

### B4.2 Lead-to-Call 60s (`lead-to-call`)

- Category: "AI receptionist" · Audience: "Home-service contractors"
- Tagline: "Every call answered and booked, even when you're on a job."
- Summary: "Forward your business number. The AI answers every call 24/7 in English or Spanish, qualifies the job, books it on your calendar and texts the customer a link to pay the visit fee."
- Price: "Starting at $197/month"
- Languages: English, Spanish
- Domain: leadtocall60.com

Who it's for: "Owner-operated home-service businesses with 1 to 15 people (plumbing, HVAC, electrical, roofing, garage doors, pest control, cleaning, remodeling) that miss calls while they are working."

The problem: "Customers who need a plumber or an AC repair call until someone answers. A missed call goes to voicemail, and the customer calls the next business, often a lead-generation call center that then charges contractors for the same job."

How it works:
1. "Forward your number. Set call forwarding from your business phone to Lead-to-Call 60s. It takes about a minute, and nothing else needs to be connected."
2. "The AI answers and qualifies. It answers in English or Spanish, asks about the job, address and urgency, and books a slot on your calendar, or transfers urgent calls straight to your cell."
3. "The customer commits. The customer gets a text with the booking and a link to pay your visit fee, and you get a notification with the job details."

What you get:
- "Every call answered 24/7 in English or Spanish"
- "Jobs booked on your calendar"
- "Visit-fee payment link sent to the customer by text"
- "Transfer of urgent calls to your phone"
- "Call recordings, transcripts and a daily summary in a phone app"

Good to know:
- "The AI identifies itself as an assistant answering for your business. Calls may be recorded, and callers are told so."
- "It never quotes prices or promises dates you didn't approve."
- "14-day money-back guarantee. Cancel anytime from your account."

### B4.3 LexOnDuty (`lexonduty`)

- Category: "Law-firm phone system" · Audience: "Small law firms"
- Tagline: "An AI receptionist and bilingual extensions for your law firm."
- Summary: "A cloud phone system for small firms. The AI receptionist answers 24/7 in the caller's language, collects the intake, books the consultation and transfers to the attorney's extension with live two-way translation."
- Price: "Starting at $297/month"
- Languages: English, Spanish, Portuguese
- Domain: lexonduty.com

Who it's for: "Solo attorneys and small firms (immigration, personal injury, family, criminal defense, employment) that receive calls from clients who speak Spanish or Portuguese, and can't staff a bilingual front desk around the clock."

The problem: "Many clients choose a lawyer by the language they can speak with. Calls that reach voicemail after hours, or a receptionist who doesn't speak the caller's language, are clients lost to the next firm."

How it works:
1. "Forward your firm's number. Your number stays yours; you forward it to LexOnDuty and give each attorney an extension."
2. "The AI receptionist takes the call. It answers in the caller's language, collects the intake questions you set, and books the consultation on the attorney's calendar."
3. "Talk to any client. When the call is transferred, the attorney speaks English and the client hears their own language, both ways, in real time."

What you get:
- "An AI receptionist answering 24/7 in English, Spanish and Portuguese"
- "Attorney extensions with live two-way translation"
- "Intake summaries in English for every call"
- "Consultations booked on your calendar"
- "Recordings and transcripts, kept per your settings"

Good to know:
- "LexOnDuty is a phone and intake tool, not a law firm. It does not give legal advice and does not create an attorney-client relationship."
- "Translation is produced by AI in real time. It is not a certified interpreter; for court, depositions and sworn statements, use a certified interpreter."
- "Your number is forwarded, never ported. You can stop forwarding at any time."
- "14-day money-back guarantee. Cancel anytime from your account."

### B4.4 DualVoz (`dualvoz`)

- Category: "Bilingual phone number" · Audience: "Spanish- and Portuguese-speaking business owners"
- Tagline: "Talk to any client in your language. They hear theirs."
- Summary: "A U.S. phone number with live two-way translation. You speak Spanish or Portuguese, your client speaks English, and each side hears the call in its own language with a delay of about two to three seconds."
- Price: "Starting at $79/month (includes 1 hour of calls)"
- Languages: English, Spanish, Portuguese
- Domain: dualvoz.com

Who it's for: "Contractors, cleaners, landscapers and other service professionals who think in Spanish or Portuguese and sell to English-speaking clients."

The problem: "Good work gets lost on the phone. An owner who isn't comfortable on an English call loses the job to someone who is, and interpreters are expensive and never there at the right moment."

How it works:
1. "Get your DualVoz number. Choose a U.S. number and use it on your website, truck and business cards, or forward your current number to it."
2. "Call or answer as usual. You speak your language; your client hears English. Your client speaks English; you hear your language."
3. "Keep a record. Every call can have a transcript in both languages, so nothing agreed gets lost."

What you get:
- "A U.S. phone number with live two-way translation"
- "Calls in and out, from your phone"
- "Transcripts in both languages"
- "1 hour of calls included every month; extra minutes available"

Good to know:
- "Translation is produced by AI in real time, with a delay of about two to three seconds. It is not a certified interpreter; don't use it for medical, legal or court situations."
- "The other person is told at the start of the call that it is being translated by AI."
- "14-day money-back guarantee. Cancel anytime from your account."

### B4.5 CertOnDuty (`certonduty`)

- Category: "Subcontractor insurance tracking" · Audience: "General contractors"
- Tagline: "Every subcontractor's insurance certificate checked, before you pay."
- Summary: "Add your subcontractors. The AI requests their certificates of insurance, checks them, warns you before they expire and flags anyone uninsured before you release payment."
- Price: "Starting at $149/month (up to 50 subcontractors)"
- Languages: English
- Domain: certonduty.com

Who it's for: "General contractors and builders with a few to about 50 regular subcontractors, who track certificates of insurance by email and spreadsheets, or not at all."

The problem: "When a subcontractor's insurance has lapsed, the payroll you paid them can be added to your own workers' compensation and liability premium at the annual audit. The surprise bill can be thousands of dollars, for a certificate nobody checked."

How it works:
1. "Add your subs. Enter each subcontractor's name and email, or upload a list. No integration needed."
2. "The AI collects and checks. CertOnDuty requests each certificate (ACORD 25), reads it and checks the coverage types, limits and dates you require."
3. "Pay with confidence. You're warned before a certificate expires, and anyone uninsured is flagged before you release payment."

What you get:
- "Automatic certificate requests and reminders to your subcontractors"
- "AI check of coverage types, limits and expiration dates"
- "Expiration alerts and a 'do not pay' flag for missing coverage"
- "An audit-ready file of every certificate, by subcontractor"

Good to know:
- "CertOnDuty is not an insurance agency or broker and does not sell insurance or give coverage advice."
- "It checks what a certificate shows. A certificate is not proof that a policy will pay a claim; confirm with the insurer when in doubt."
- "14-day money-back guarantee. Cancel anytime from your account."

### B4.6 Vinci Billing (`vinci-billing`)

- Category: "Healthcare billing" · Audience: "Independent medical practices"
- Badge: "Early access"
- Tagline: "Send what you already have. Get back a claim that is coded, checked and backed by your documentation, with your physician approving every claim."
- Summary: "A documentation-backed claim review layer for independent practices. Vinci Billing prepares and checks claims against the visit record, and a clinician approves every one before it goes out."
- Price: not shown
- CTA: [Request early access] → https://vincibilling.ai
- Domain: vincibilling.ai
- Languages: English

Who it's for: "Independent U.S. practices with roughly one to ten providers, predictable outpatient visits, a clinician who resolves documentation questions and a billing specialist, in-house or contracted."

The problem: "Claims often go out without anyone checking that the documentation supports them. The gap is found after the denial, when the visit is weeks old and rework costs staff time and cash. Small practices can't afford a dedicated coder or an EHR migration to fix it."

How it works:
1. "Send what you already have. The front desk uploads the visit documentation and insurance information through a secure workflow."
2. "We prepare and check. Vinci Billing proposes codes and checks them against the source documentation, showing where each element comes from."
3. "Your clinician approves. Nothing is submitted without human approval. Approved claims go to your existing billing workflow."

What you get:
- "Claims linked to the documentation that supports them"
- "Checks before submission, not after denial"
- "Human approval on every claim"
- "Works alongside your current biller and systems"

Good to know:
- "Vinci Billing is in a controlled early-access launch with a small number of partner practices."
- "A Business Associate Agreement is signed before any patient information is shared."
- "We don't promise a denial rate, reimbursement amount or audit outcome."

## B5. Approach (`/approach`)

Meta title: "Our approach | Vinci Intelligence"
Meta description: "How Vinci Intelligence builds AI products: narrow on purpose, self-serve, honest about AI, and careful with your data."

- H1: "How we build"
- Intro: "We build small products that each do one job completely. These are the rules every Vinci product has to pass before it launches."

`PrincipleList`:

1. H2 "Narrow on purpose"
   "Most small businesses don't need another platform. They need one specific problem gone. Every Vinci product starts from a single, measurable loss (a call not answered, an emergency not dispatched, a client lost to a language barrier, a certificate not checked) and is done when that loss is gone. If a feature doesn't serve that job, it doesn't ship."

2. H2 "Self-serve, from the first click"
   "You can buy, set up, use and cancel every Vinci product without talking to us. Most products start with simple call forwarding, and a test call lets you hear it working before your customers do. If a product needs us on a call to work, we haven't finished building it."

3. H2 "Honest about AI"
   "Our voice agents tell people they are AI assistants working for your business. They follow the rules you set, hand off to a person when they should, and never promise prices, dates or outcomes you didn't approve. Every conversation is recorded in a summary you can read."

4. H2 "Your phone is the office"
   "Our customers are on job sites, in trucks and behind counters. Every Vinci product runs in the phone's browser, installs on your home screen like an app and notifies you when something needs you. No app store, no laptop required."

5. H2 "Your language, their language"
   "Many owners run their business in Spanish or Portuguese and sell in English. Where it matters, our products talk to your customers in their language and report to you in yours."

6. H2 "Your data is for your service"
   "We use your business data to run the service you pay for. We don't sell it, and we don't use one customer's data in another customer's ads. Healthcare data is handled only under a Business Associate Agreement and never used for marketing."

7. H2 "Prices you can see"
   "Prices are on each product's site. No setup fees, no long contracts, and cancellation is a button in your account."

8. H2 "We measure what matters to you"
   "We judge each product by what changes in your business: calls answered, jobs booked, emergencies dispatched, clients served in their language, certificates checked. If a product doesn't deliver that, we fix it or we stop selling it."

Closing band:
- H2 "See the products built this way"
- [See our products] → `/products`

## B6. About (`/about`)

Meta title: "About | Vinci Intelligence"
Meta description: "Vinci Intelligence LLC is a U.S. company building narrow, self-serve AI products for small businesses that big software leaves behind."

- H1: "About Vinci Intelligence"
- Lead: "We build AI products for the businesses that keep the country running and that most software ignores: landlords, contractors and their subcontractors, small law firms, owners who work in Spanish or Portuguese, and independent clinics."

H2 "Why we exist"
"Small businesses lose money in the gaps between their tools: the call that went to voicemail, the tenant emergency at night, the client who spoke another language, the subcontractor whose insurance lapsed. Big software can fix some of this, if you have the time, the budget and someone to set it up. Most owners don't. We build products that close one gap each, that anyone can start from their phone in minutes."

H2 "What we build"
"Narrow AI products, each with its own name, its own site and a single job: answering a rental property's maintenance line day and night, answering and booking a contractor's calls, running a small law firm's phone with bilingual extensions, translating a business call live in both directions, and checking subcontractors' insurance certificates before payment. Vinci Billing, on its own early-access track, checks medical claims against the documentation. They share one engineering foundation for voice, messaging, payments and security, so each new product can launch quickly and work reliably."
[See our products] → `/products`

H2 "Who we are"
"Vinci Intelligence LLC is a Delaware limited liability company. Our team has spent years building and operating AI voice agents, telephony and messaging for businesses at scale, and running digital acquisition on Meta's platforms. We bring that operating experience to products designed for the U.S. small-business market."
- No leadership card, no founder name and no photos (decided 6 Dec 2026): the brand is the company and its products; sales are online and self-serve.

Optional paragraph, rendered only when `showEngineeringPartner=true` (default `false`), H3 "Engineering partner": "Vinci Intelligence works with Hal-AI, an AI company in Brazil, as its engineering partner for voice and messaging technology, under a license agreement." → link "hal-ai.com". Do not enable until the license agreement is signed.

H2 "How we grow"
"We launch products in small, measured steps and keep the ones that clearly help their customers. Each product stands on its own results. That's why some products on our site are marked Coming soon: they are being finished, and they'll launch when they pass our own tests."

H2 "Platforms we build on"
Text-only list: "Meta's business platform for reaching customers · Stripe for payments · U.S. telephony and messaging carriers for calls and texts · Leading AI model providers for language and voice"
Small print: "Names are trademarks of their owners and do not imply endorsement." `TODO(fact)`: if Meta Business Partner status is confirmed for Vinci Intelligence LLC, replace the first item with "Meta Business Partner" and add the official badge per Meta's brand guidelines.

Closing band: H2 "Want to work with us?" "Partners, press and the occasional great engineer: we'd like to hear from you." [Contact us] → `/contact`

## B7. Trust & Security (`/trust`)

Meta title: "Trust & Security | Vinci Intelligence"
Meta description: "How Vinci Intelligence protects customer data, uses AI responsibly and handles calls, texts and healthcare information."

- H1: "Trust & Security"
- Intro: "Our customers trust us with their phone lines, their customers and their numbers. This page explains how we protect that trust. Each product's own privacy policy and terms give the details for that product."

H2 "Data protection"
- "Encryption in transit (TLS) for all sites and apps, and encryption at rest for credentials and third-party tokens."
- "Each customer's data is separated by account, and every request is checked against the account it belongs to."
- "Access to production systems is limited to named staff, with multi-factor authentication."
- "Payments are processed by Stripe. We never see or store full card numbers."
- "Recordings and transcripts are kept for a limited time (12 months by default unless a product says otherwise) and deleted when you close your account, within 30 days."

H2 "Responsible AI"
- "Our voice agents identify themselves as AI assistants."
- "They follow the instructions and limits each business sets, and transfer to a person when a conversation needs one."
- "They do not make legal, tax or medical decisions. When a caller describes a situation with risk to life, such as fire or gas, they tell the caller to call 911 first."
- "Live translation is produced by AI and is not a certified interpreter."
- "We review conversation quality and fix errors we find. You can always read what the AI said."

H2 "Calls and texts"
- "Our products mainly answer calls and texts that people make to a business. When a product contacts someone, it is a person who asked to be contacted or who already works with that business, such as a tenant, a customer with a booking or a subcontractor."
- "Callers are told when a call is answered by AI and when it may be recorded or translated."
- "Text messages follow U.S. carrier registration rules (A2P 10DLC) and honor STOP requests immediately."
- "We don't place automated marketing calls."

H2 "Healthcare information (Vinci Billing)"
- "Vinci Billing signs a Business Associate Agreement before any patient information is shared."
- "Patient information is never used for marketing and never appears in notifications."
- "Every claim is approved by a person at the practice before submission."

H2 "Reporting a security issue"
"If you believe you've found a security vulnerability in any Vinci product, email security@vinci-intelligence.com. Please give us a reasonable time to fix it before disclosing it publicly. We will acknowledge your report within three business days." Also publish `/.well-known/security.txt` with the same contact.

H2 "Privacy requests"
"To access, correct or delete your personal information, email privacy@vinci-intelligence.com or use the contact form with the topic 'Privacy request'."

## B8. Contact (`/contact`)

Meta title: "Contact | Vinci Intelligence"
Meta description: "Contact Vinci Intelligence for partnerships, press, privacy requests or help finding the right product support."

- H1: "Contact us"
- Intro: "We read every message. For help with a product you already use, the fastest route is the support link inside that product's app."

Side panel:
- "General: info@vinci-intelligence.com"
- "Press: press@vinci-intelligence.com"
- "Privacy: privacy@vinci-intelligence.com"
- "Security: security@vinci-intelligence.com"
- "We usually reply within two business days." `TODO(fact)`: confirm the response time you can keep.
- No phone number. `TODO(fact)`: add a phone number only if a staffed line exists (A2P brand vetting accepts email).

Form labels:
- "Your name"
- "Email"
- "Company (optional)"
- "What's this about?" options: "I'm a customer of a Vinci product" · "Partnership or integration" · "Press" · "Privacy request" · "Something else"
- "Which product?" (when customer) options from `products.json`
- "Message" placeholder: "Tell us what you need. If it's about a product, include the email on your account."
- Consent checkbox: "I agree that Vinci Intelligence may use this information to reply to my message, as described in the Privacy Policy." (link)
- "Mobile number (optional)" (US format, E.164 stored)
- SMS consent checkbox (v1.1), **unchecked by default**, optional, separate from the checkbox above, only enabled when a mobile number is entered: "I agree to receive text messages from Vinci Intelligence LLC at the number provided about my request and Vinci product updates. Message frequency varies. Msg & data rates may apply. Reply HELP for help, STOP to opt out. Consent is not a condition of purchase. See our Privacy Policy and SMS Terms." (both links)
- [Send message]

States:
- Sending: "Sending…"
- Success: H2 "Thanks, we got your message." "We've sent a confirmation to [email]. We usually reply within two business days."
- Validation errors: "Please enter your name." / "Please enter a valid email address." / "Please tell us a little more (at least 20 characters)." / "Please accept to continue."
- Rate limited: "You've sent several messages in a short time. Please try again later or email info@vinci-intelligence.com."
- Server error: "Something went wrong on our side. Please try again, or email info@vinci-intelligence.com."

## B9. Launch alerts (`/notify`)

Meta title: "Get launch alerts | Vinci Intelligence"
Meta description: "Get one email, or a phone notification, on the day a new Vinci Intelligence product launches."

- H1: "Get launch alerts"
- Intro: "We're launching new products one after another. Choose the ones you care about and we'll tell you the day they go live. One message per launch, nothing else."

Form:
- "Email"
- "Which products?" checkboxes: every `coming_soon` product (pre-selected from `?product=`), plus "Anything new from Vinci"
- "Preferred language" options: "English" · "Español" · "Português"
- Toggle (when Web Push supported): "Also notify me on this device"
  - iOS not installed, replace toggle with: "On iPhone, add this site to your Home Screen first to get notifications on this device."
- Consent: "Send me launch emails for the products I selected. I can unsubscribe at any time with one click."
- [Get notified]

States:
- Submitted: H2 "Check your inbox." "We sent a confirmation link to [email]. Click it to start receiving launch alerts."
- `?confirmed=1`: H2 "You're on the list." "We'll email you when [products] launch."
- `?unsubscribed=1`: H2 "You've been unsubscribed." "You won't get more launch alerts from us. Changed your mind? Sign up again anytime."
- Push granted: "Notifications are on for this device."
- Push denied: "Notifications are blocked for this site in your browser settings. You'll still get emails."
- If no product is `coming_soon`: replace checkboxes with "All our current products are live. Sign up to hear about the next one." and keep only "Anything new from Vinci".

## B10. Press & brand kit (`/press`)

Meta title: "Press & brand kit | Vinci Intelligence"
Meta description: "Company facts, boilerplate and logo files for Vinci Intelligence."

- H1: "Press & brand kit"

H2 "About Vinci Intelligence (boilerplate)"
"Vinci Intelligence LLC is a U.S. company that builds narrow, self-serve AI products for small businesses. Its products, including KeyOnDuty, Lead-to-Call 60s, LexOnDuty, DualVoz, CertOnDuty and Vinci Billing, each solve one specific problem, from answering a landlord's maintenance line at 2 a.m. to translating a business call live in both directions. Every product is bought online, starts working in minutes and runs on a phone. Learn more at vinci-intelligence.com."
(Generate the product list in the boilerplate from `products.json`, live and early-access first; include coming-soon products only if at least one product is live, otherwise use "Its first products include…".)

H2 "Fast facts"
- "Legal name: Vinci Intelligence LLC"
- "Incorporated in: Delaware, United States"
- "Founded: 2026" (Delaware Certificate of Formation filed November 20, 2026)
- "Website: vinci-intelligence.com"
- "Press contact: press@vinci-intelligence.com"

H2 "Logos and colors"
- Download links: "Logo, full color (SVG, PNG)" · "Logo, white (SVG, PNG)" · "Icon (SVG, PNG)" · "Full brand kit (ZIP)"
- Color swatches: Navy #101b31 · Teal #136d64 · Mint #9ee5d3
- Usage note: "Please don't alter, recolor or stretch the logo. Leave clear space around it equal to the height of the 'V'."

## B11. Legal pages

All legal pages carry, at the top: "Last updated: [date from build config]". Translated versions carry: "This translation is provided for convenience. If there is any difference, the English version prevails."

`TODO(fact)`: these texts are a sound starting point for a small U.S. company website, but they must be reviewed by U.S. counsel before launch. Product-specific privacy policies and terms live on each product's site and are not replaced by these pages.

### B11.1 Privacy Policy (`/legal/privacy`)

H1 "Privacy Policy"

"This Privacy Policy explains how Vinci Intelligence LLC ("Vinci", "we", "us") collects and uses personal information through vinci-intelligence.com (the "Site"). Each Vinci product has its own privacy policy, available on that product's site, which applies when you use the product."

H2 "Information we collect"
- "Information you give us: your name, email address, company, and the content of messages you send through our contact form; your email address, language and product choices when you sign up for launch alerts."
- "Device notifications: if you turn on notifications, your browser gives us a push subscription address. It does not identify you by name."
- "Information collected automatically: pages visited, approximate location derived from your IP address, browser and device type, and the website or ad that brought you here. With your consent, cookies and similar technologies, including the Meta Pixel, collect information about your visit for analytics and advertising measurement."

H2 "How we use information"
- "To reply to your messages and route them to the right team."
- "To send the launch alerts you asked for."
- "To operate, secure and improve the Site, and to prevent spam and abuse."
- "With your consent, to measure the performance of our advertising."
- "To comply with law and enforce our terms."

H2 "How we share information"
"We don't sell your personal information. We share it only with service providers that help us run the Site (such as hosting, email delivery and spam protection), under contracts that limit their use of it; with Meta, for advertising measurement, when you consent to marketing cookies; when required by law; or as part of a merger, acquisition or sale of assets, with notice to you."

H2 "Text messages (SMS)"
"If you give us your mobile number and agree to receive text messages, we use it only to send the messages you agreed to. We do not sell, rent or share mobile phone numbers, SMS opt-in data or consent with third parties or affiliates for marketing or promotional purposes. Text messaging originator opt-in data and consent will not be shared with any third parties, except service providers that deliver the messages on our behalf. Reply STOP to any message to opt out, or HELP for help."

H2 "Your choices"
- "Unsubscribe from launch alerts with the link in any email."
- "Turn off device notifications in your browser settings."
- "Change cookie choices with 'Cookie settings' in the footer. We honor Global Privacy Control signals as a request to opt out of marketing cookies."

H2 "Your rights"
"Depending on where you live, you may have the right to access, correct, delete or obtain a copy of your personal information, and to opt out of targeted advertising. To make a request, email privacy@vinci-intelligence.com. We will verify your request and respond within the time required by law. We won't discriminate against you for exercising these rights."

H2 "Retention"
"We keep contact messages for up to 24 months, launch-alert subscriptions until you unsubscribe, and unconfirmed sign-ups for 14 days."

H2 "Security"
"We use reasonable technical and organizational measures to protect personal information, including encryption in transit. No method of transmission or storage is completely secure."

H2 "Children"
"The Site is intended for business users and is not directed to children under 13. We don't knowingly collect their information."

H2 "International users"
"We are based in the United States, and information is processed in the United States."

H2 "Changes"
"We'll post any changes on this page and update the date above. Material changes will be highlighted on the Site."

H2 "Contact"
"Vinci Intelligence LLC · 8 The Green, Suite A, Dover, DE 19901 · privacy@vinci-intelligence.com"

### B11.2 Website Terms of Use (`/legal/terms`)

H1 "Website Terms of Use"

"These terms govern your use of vinci-intelligence.com (the "Site"), operated by Vinci Intelligence LLC. Use of any Vinci product is governed by that product's own terms."

H2 "Using the Site"
"You may use the Site for lawful purposes. Don't attempt to disrupt it, access it by automated means that place an unreasonable load on it, or submit content that is unlawful, misleading or harmful."

H2 "Information on the Site"
"We describe our products as accurately as we can. Products marked 'Coming soon' or 'Early access' are not generally available, and their features and prices may change before launch. Prices and features of live products are set on each product's site and in its terms."

H2 "Intellectual property"
"The Site and its content, including the Vinci Intelligence name and product names, logos and design, belong to Vinci Intelligence LLC or its licensors. You may use the materials in our press kit to write about Vinci, following the usage notes."

H2 "Third-party links"
"The Site links to other sites, including our product sites and third-party services. We're not responsible for third-party sites."

H2 "Disclaimers"
"The Site is provided 'as is'. To the extent permitted by law, we disclaim all warranties, express or implied, about the Site."

H2 "Limitation of liability"
"To the extent permitted by law, Vinci Intelligence LLC will not be liable for indirect, incidental, special or consequential damages arising from your use of the Site, and our total liability relating to the Site will not exceed one hundred U.S. dollars."

H2 "Governing law"
"These terms are governed by the laws of the State of Delaware, without regard to conflict-of-law rules." `TODO(fact)`: confirm with counsel.

H2 "Changes and contact"
"We may update these terms by posting a new version here. Questions: info@vinci-intelligence.com."

### B11.2b SMS Terms (`/legal/sms-terms`) (v1.1)

H1 "SMS Terms"

"These terms apply to text messages sent by Vinci Intelligence LLC ("Vinci") under the **Vinci Intelligence Alerts** program. Each Vinci product that sends text messages (such as KeyOnDuty and Lead-to-Call 60s) publishes its own SMS terms on its own site with the same rules."

H2 "What you'll receive"
"Replies to your requests and, if you opted in, updates about Vinci products. Message frequency varies."

H2 "Cost"
"Msg & data rates may apply. Check your mobile plan for details."

H2 "How to opt out or get help"
"Reply STOP to any message to stop receiving texts. We'll send one message confirming you've opted out, and then no more. Reply START to opt back in. Reply HELP for help, or contact info@vinci-intelligence.com." `TODO(fact)`: add the US support phone number once it exists.

H2 "Consent"
"Consent to receive text messages is not a condition of any purchase. We collect consent only through an unchecked checkbox that you choose to tick."

H2 "Carriers"
"Carriers are not liable for delayed or undelivered messages."

H2 "Privacy"
"We do not sell, rent or share mobile phone numbers, SMS opt-in data or consent with third parties or affiliates for marketing or promotional purposes. See our Privacy Policy."

### B11.3 Cookie Policy (`/legal/cookies`)

H1 "Cookie Policy"

"Cookies are small files stored by your browser. We use them as follows."

Table (generate from the consent config so it stays accurate):

| Category | Purpose | Examples | Default |
|---|---|---|---|
| Necessary | Security, language, cookie choice | `vinci_consent`, `vinci_locale` | Always on |
| Analytics | Count visits and understand which pages are useful | Self-hosted analytics (if enabled) | Off until you accept |
| Marketing | Measure ads on Meta's platforms | Meta Pixel (`_fbp`, `_fbc`) | Off until you accept |
| Attribution | Remember which ad or link brought you here, so the product site you visit next can credit it | `vinci_utm` (30 days) | Marketing category |

"Change your choice at any time with 'Cookie settings' in the footer, or delete cookies in your browser settings."

### B11.4 Accessibility Statement (`/legal/accessibility`)

H1 "Accessibility Statement"

"We want everyone to be able to use our Site. We design and test it to meet the Web Content Accessibility Guidelines (WCAG) 2.2, level AA. If something on the Site is hard to use, please tell us at info@vinci-intelligence.com with the page address, and we'll work to fix it and to provide the information in another way."

## B12. System pages, form states and emails

### 404 (`/404`)
- H1 "We couldn't find that page."
- "The link may be old, or the page may have moved."
- [Go to the home page] · [See our products]

### Offline (`/offline`)
- H1 "You're offline."
- "Check your connection and try again. Pages you've already visited are still available."
- [Try again]

### Product page for a paused product
- Served as 404 (see 5.2).

### Email: contact auto-reply
- Subject: "We got your message"
- Body:
"Hi [first name],

Thanks for contacting Vinci Intelligence. We've received your message about "[topic]" and we usually reply within two business days.

If your question is about a product you use, the support link inside that product's app is the fastest way to reach the right team.

Vinci Intelligence
vinci-intelligence.com"

### Email: confirm launch alerts
- Subject: "Confirm your Vinci launch alerts"
- Body:
"Hi,

Please confirm that you want launch alerts for: [product list].

[Confirm my alerts]

If you didn't ask for this, ignore this email and you won't hear from us.

Vinci Intelligence
vinci-intelligence.com"

### Email: product launch
- Subject: "[Product name] is live"
- Preheader: "[Tagline]"
- Body:
"Hi,

You asked us to tell you when [Product name] launched. It's live today.

[Tagline]

[Price line, if showPrice]

[See [Product name]] (→ product url with UTM `utm_source=vinci-alerts&utm_medium=email&utm_campaign=launch-[id]`)

You're receiving this because you signed up for Vinci launch alerts. Unsubscribe with one click: [Unsubscribe]

Vinci Intelligence LLC · 8 The Green, Suite A, Dover, DE 19901"

Launch emails need a valid physical postal address (CAN-SPAM): `MAIL_POSTAL_ADDRESS="8 The Green, Suite A, Dover, DE 19901"` in `.env.example`. The API must still refuse `POST /api/admin/launch` while `MAIL_POSTAL_ADDRESS` is empty.

### Web Push: product launch
- Title: "[Product name] is live"
- Body: "[Tagline, max 110 chars]"
- Click → product url with `utm_source=vinci-alerts&utm_medium=push`

---

# PART C. LAUNCH CHECKLIST AND OPEN FACTS

Items the coding agent must not invent. Each has a safe fallback so the site can go live before every item is answered.

| # | Open fact | Where used | Fallback until confirmed |
|---|---|---|---|
| 1 | U.S. business/mailing address: **8 The Green, Suite A, Dover, DE 19901** (registered office, A Registered Agent, Inc.; from the Certificate of Formation) | Footer, Privacy, launch emails | Filled. Before the first launch email, confirm the agent accepts and forwards ordinary mail for the company |
| 2 | Formation year | Press fast facts | Filled: 2026 |
| 3 | Founder on the site | About, Press | Decided: no name, no photo, no leadership card |
| 4 | Product domains (v1.5): all owned. keyonduty.com, leadtocall60.com, lexonduty.com, dualvoz.com, certonduty.com (+ vincibilling.ai). Product sites are not up yet (DNS of the four new domains not configured on Dec 11) | `products.json` `domain`, `url`, `siteOnline` | `siteOnline: false`: domain shown as text, no outbound link; products stay `coming_soon` with "Get notified" |
| 5 | Meta Business Partner status for Vinci Intelligence LLC: Marcos confirmed it can be inherited by Vinci; pending until the status shows on Vinci's own Meta business portfolio (621527642015553) | About, Endorsement strip | Text "We build on Meta's business platform", no badge, until the transfer is visible in Meta |
| 6 | Hal-AI license agreement signed | About optional paragraph | `showEngineeringPartner=false` |
| 7 | Final logo files | Header, favicon, press kit | Generated SVG wordmark from section 7 |
| 8 | Email: ONE mailbox **info@vinci-intelligence.com**. privacy@, press@ and security@ are free aliases that forward to info@ (for example Cloudflare Email Routing). no-reply@ is a sending address on a transactional email service (SMTP/API), not a mailbox. | Contact, Trust, emails | info@ and the aliases must exist before go-live |
| 9 | Reply-time promise | Contact page, auto-reply | "We usually reply within two business days" |
| 10 | (v1.2, kept in v1.5) Never write "free trial", "try free" or "free" plans on this site | B2-B4 | Use "14-day money-back guarantee" |
| 11 | Legal review of B11 texts | Legal pages | Publish as drafted only after the owner accepts the risk |
| 12 | Trademark filings | Footer small print | Use "Product names are trademarks of Vinci Intelligence LLC. Other names belong to their owners." |
| 13 | Analytics choice (self-hosted or none) | Section 11 | No analytics beyond Meta Pixel with consent |
| 14 | SPF, DKIM, DMARC records | Email deliverability | Must exist before go-live |
| 15 | **Twilio Customer Profile (A2P 10DLC):** SMS provider is Twilio (decided 6 Dec 2026; A2P brand registered). Update the Twilio Customer Profile: website -> vinci-intelligence.com (today vincibilling.ai), phone -> a US number (today a Brazilian number). | Brand/campaign registration | Do not submit any SMS campaign for review until this is done and the pages in rule "A2P 10DLC readiness" are live |
| 16 | US support phone number | SMS Terms, provider profile, Contact | SMS Terms show email only; campaign registration waits for the number |
| 17 | (v1.5) Retired products ClaimLift, SubShield, I-9 Binder, CA Wage Audit | Everywhere | Removed. Old routes 301 to `/products`; never link to their domains |
| 18 | (v1.5) Final language list and extra-minute price per product | B4, `products.json` | Use the languages and prices in this file; the owner updates `products.json` if they change at launch |

Go-live order suggestion: (1) static site with Home, Products, product pages, About, Approach, Trust, Contact, legal pages, and the contact API; (2) launch alerts with double opt-in and Web Push; (3) ES and PT translations after review. Step 1 is enough for Meta business verification and A2P 10DLC brand registration, which need a live site with legal name, contact and privacy policy.
