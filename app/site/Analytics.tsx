"use client";
import { useEffect } from "react";
import { HYPE_SOCIALS, SOCIALS } from "./data";
import { GA_ID, track } from "./ga";

const HOSTS = ["ammarmontaser.com", "www.ammarmontaser.com"];
const PROFILES = [
  ...SOCIALS.map(([network, url]) => ({ network, url, account: "ammar" })),
  ...HYPE_SOCIALS.map(([network, url]) => ({ network, url, account: "hype" })),
];

type W = Window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void };

/** Loads GA4 once the page is interactive, on the real domain only. ?ga_debug=1 turns it on anywhere, in debug mode. */
function load() {
  const w = window as W;
  const debug = new URLSearchParams(location.search).get("ga_debug") === "1";
  if (!GA_ID || w.gtag || !(debug || HOSTS.includes(location.hostname))) return;
  w.dataLayer = w.dataLayer || [];
  w.gtag = function () {
    w.dataLayer!.push(arguments); // gtag.js only understands the arguments object, not an array
  };
  w.gtag("js", new Date());
  w.gtag("config", GA_ID, debug ? { debug_mode: true } : {});
  const s = document.createElement("script");
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
  document.head.appendChild(s);
}

/** Where on the page a link sits: "nav", "footer" or the id of its section. */
function place(a: Element) {
  const box = a.closest("header, footer, section[id]");
  return box?.id || (box?.tagName === "HEADER" ? "nav" : box?.tagName === "FOOTER" ? "footer" : "page");
}

/** One listener for every link. It only reads the click, so navigation is never held up. */
function onClick(e: MouseEvent) {
  if (e.type === "auxclick" && e.button !== 1) return; // middle click opens a tab, right click does not
  const a = (e.target as Element | null)?.closest?.<HTMLAnchorElement>("a[href]");
  if (!a || !/^https?:$/.test(a.protocol) || a.host === location.host) return;
  const u = new URL(a.href);
  const host = u.hostname.replace(/^www\./, "");
  const spot = u.searchParams.get("utm_content") || place(a);
  const profile = PROFILES.find((p) => p.url === a.href);
  if (host === "hypeapp.me") track("hype_click", { destination: u.pathname, spot });
  else if (host === "apps.apple.com") track("store_click", { store: "AppStore", spot });
  else if (host === "play.google.com") track("store_click", { store: "GooglePlay", spot });
  else if (profile) track("social_click", { network: profile.network, account: profile.account, spot });
  else track("outbound_click", { destination: host + u.pathname, spot });
}

export default function Analytics() {
  useEffect(() => {
    load();
    document.addEventListener("click", onClick, true);
    document.addEventListener("auxclick", onClick, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("auxclick", onClick, true);
    };
  }, []);
  return null;
}
