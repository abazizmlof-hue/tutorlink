// Free teacher-join offer config. Override dates with NEXT_PUBLIC_FREE_OFFER_START / NEXT_PUBLIC_FREE_OFFER_END.
export const FREE_OFFER_START_DATE =
  process.env.NEXT_PUBLIC_FREE_OFFER_START || "2026-12-17";
export const FREE_OFFER_END_DATE =
  process.env.NEXT_PUBLIC_FREE_OFFER_END || "2027-01-11";
export const FREE_OFFER_TRIAL_DAYS = 25;

const DAY_MS = 24 * 60 * 60 * 1000;
const START_MS = Date.parse(`${FREE_OFFER_START_DATE}T00:00:00.000Z`);
const END_DAY_MS = Date.parse(`${FREE_OFFER_END_DATE}T00:00:00.000Z`);

/** Offer runs from the start date through the end date (UTC, inclusive). */
export function isFreeOfferActive(now = new Date()) {
  return now.getTime() >= START_MS && now.getTime() < END_DAY_MS + DAY_MS;
}

/** Days left until the end date, counted by calendar day. Returns 0 after the offer ends. */
export function getFreeOfferDaysLeft(now = new Date()) {
  if (!isFreeOfferActive(now)) return 0;
  const todayMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Math.max(1, Math.round((END_DAY_MS - todayMs) / DAY_MS));
}

/** Trial end date: 25 days from the teacher's own registration date. */
export function getTrialEndDate(registeredAt: Date) {
  return new Date(registeredAt.getTime() + FREE_OFFER_TRIAL_DAYS * DAY_MS);
}

/** Trial start date derived from its end date. */
export function getTrialStartDate(trialEndsAt: Date) {
  return new Date(trialEndsAt.getTime() - FREE_OFFER_TRIAL_DAYS * DAY_MS);
}

/** Days left until a date, counted by calendar day. Returns 0 after it passes. */
export function getDaysLeftUntil(endDate: Date, now = new Date()) {
  const endMs = Date.UTC(endDate.getUTCFullYear(), endDate.getUTCMonth(), endDate.getUTCDate());
  const todayMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Math.max(0, Math.round((endMs - todayMs) / DAY_MS));
}
