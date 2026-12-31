# KeyOnDuty — Meta Pixel, WEBSITE keyonduty.com (v1.0)

> 31 Dec 2026. Hand this file to the AI coding agent of the **website** (`keyonduty.com`, websites server 147.93.15.35). It completes `website (v1.2.2).md`, whose `.env` left `VITE_META_PIXEL_ID` empty. No secrets here. The website sends **browser events only**; Conversions API lives in the app (`meta-pixel-capi (v1.2).md`, app developer).

## 1. `.env` (single file at the project root)

```
VITE_META_PIXEL_ID=1635977311899838
```

## 2. Base code and consent

- Meta Pixel base code on every page, loaded through the existing cookie banner: `fbq('consent','revoke')` before `fbq('init', ...)`, `fbq('consent','grant')` when the visitor accepts marketing cookies (same banner and Consent Mode as GA4).
- If the visitor chose "Do not sell or share my personal information" or the browser sends Global Privacy Control, do not load the pixel.
- Do not change the cookie domain: `_fbp` must live on `.keyonduty.com` so go. and app. read the same value.

## 3. Events

| Event | When | Params |
|---|---|---|
| `PageView` | every page (pixel default) | — |
| `ViewContent` | sample call played, or the pricing section scrolls into view (once per page load each) | `content_name: "sample_call"` or `"pricing"` |
| `Lead` | only if a form that captures e-mail/phone is submitted on the website (notify / SMS opt-in) | `content_name: "<form name>"`; `eventID: "lead_<uuid>"` returned by the form endpoint |

Do not fire `InitiateCheckout` or `Purchase` on the website: they belong to go./app.

## 4. Pass attribution to the landing (important for results)

- On the first hit, save `utm_*`, `fbclid` and Meta ids `mc_cid`, `mc_asid`, `mc_aid`, `mc_pl` (from the ad URL) in a first-party cookie, **domain `.keyonduty.com`**, 90 days, first touch and last touch.
- Every link to `go.keyonduty.com` or `app.keyonduty.com` must carry those parameters in the query string as well (in case the cookie is blocked).

## 5. Privacy page

Make sure the Privacy Policy says we use the Meta Pixel (cookies `_fbp`/`_fbc`) for advertising measurement, after consent, and links "Your privacy choices / Do not sell or share". Keep the existing SMS paragraph verbatim.

## 6. Test

Events Manager > KeyOnDuty > Test events: open the site, accept cookies, see `PageView` and `ViewContent`; refuse cookies in another session and see nothing.
