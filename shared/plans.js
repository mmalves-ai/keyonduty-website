// Single source of truth for the price shown on the website (Vinci Intelligence website spec
// v1.5, Part B4.2, owner decision 11 Dec 2026). The website does not sell by itself: its
// "Get started" buttons open the product app's signup (app.keyonduty.com/signup?plan=...).
// One monthly plan shown, "Starting at USD 197/month (up to 150 doors)" = the app's Standard
// plan (keyonduty-app shared/constants.js PLANS.standard: priceUsd 197, limits.doors 150).
// No setup fee, no annual plan, no free trial; 14-day money-back guarantee.

export const CURRENCY = "USD";
export const REFUND_WINDOW_DAYS = 14;

export const PLAN = Object.freeze({
  id: "keyonduty",
  // The app plan this price is (signup ?plan=standard preselects it).
  appPlan: "standard",
  priceUsd: 197,
  // A starting price: copy always says "Starting at", never a flat or final price.
  startingAt: true,
  // Size note shown with the price: "up to 150 doors" (rental units).
  maxDoors: 150,
  billing: "monthly",
  languages: Object.freeze(["en", "es"]),
});

/** "USD 197/month" (site price format; the copy adds the "Starting at" wording). */
export function formatPlanPrice() {
  return `${CURRENCY} ${PLAN.priceUsd}/month`;
}
