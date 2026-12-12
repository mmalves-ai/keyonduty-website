// Single source of truth for the price shown on the website (Vinci Intelligence website spec
// v1.5, Part B4.2, owner decision 11 Dec 2026). Information only: the website sells nothing.
// One monthly plan, "Starting at USD 197/month (up to 150 doors)". No tiers, no usage limits, no setup fee, no
// annual plan, no free trial; 14-day money-back guarantee.

export const CURRENCY = "USD";
export const REFUND_WINDOW_DAYS = 14;

export const PLAN = Object.freeze({
  id: "keyonduty",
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
