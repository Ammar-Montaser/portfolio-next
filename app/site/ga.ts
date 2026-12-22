/** Google Analytics 4 measurement id for ammarmontaser.com (public). Leave it empty to turn analytics off. */
export const GA_ID = "G-D0PK0W2QLV";

/** Sends one event to GA4. Does nothing when analytics is off or blocked. Never pass personal data. */
export function track(event: string, params: Record<string, string> = {}) {
  if (typeof window === "undefined") return;
  (window as { gtag?: (...args: unknown[]) => void }).gtag?.("event", event, params);
}
