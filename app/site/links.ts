/**
 * Tracked links to Hype. Every link from this site carries the same source, so
 * GA4 on hypeapp.me and Hype's own attribution code (hype-landing,
 * app/lib/client/attribution.ts) both file the visit, and any later install, here:
 *   source ammarmontaser / medium referral / campaign portfolio / content = the spot on the page
 * Hype reads utm_source when there is no ?src=, so the utm_* set is enough.
 * Keep these names stable: changing one splits the history in the reports.
 */
export const SOURCE = "ammarmontaser";
export const MEDIUM = "referral";
export const CAMPAIGN = "portfolio";

const HYPE = /^https?:\/\/(www\.)?hypeapp\.me([/?#]|$)/i;

/** Adds the source to a hypeapp.me address. Anything else, or a link that already names a source, comes back unchanged. */
export function hypeLink(url: string, spot: string): string {
  if (!HYPE.test(url)) return url;
  const u = new URL(url);
  if (u.searchParams.has("src") || u.searchParams.has("utm_source")) return url;
  u.searchParams.set("utm_source", SOURCE);
  u.searchParams.set("utm_medium", MEDIUM);
  u.searchParams.set("utm_campaign", CAMPAIGN);
  u.searchParams.set("utm_content", spot);
  return u.toString();
}

// Direct store buttons, built the way Hype's storeUrl() builds them, so installs
// from here and installs through hypeapp.me land under the same campaign.
const ios = new URL("https://apps.apple.com/app/apple-store/id6742203827");
ios.searchParams.set("pt", "127634251"); // App Store Connect provider token (public)
ios.searchParams.set("ct", `${SOURCE}-${CAMPAIGN}`.slice(0, 30)); // campaign names are capped at 30
ios.searchParams.set("mt", "8");
export const IOS_LINK = ios.toString();

const android = new URL("https://play.google.com/store/apps/details?id=com.thc.bump");
android.searchParams.set("referrer", new URLSearchParams({ utm_source: SOURCE, utm_medium: MEDIUM, utm_campaign: CAMPAIGN }).toString());
export const ANDROID_LINK = android.toString();
