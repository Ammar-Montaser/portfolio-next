import type { MetadataRoute } from "next";
import { URL_ } from "./site/seo";

// Everything is open to everyone. Search and AI crawlers are named so it's explicit that they may read and cite this site.
// Most names checked against each company's own documentation, December 2026.
const CRAWLERS = [
  "Googlebot", "Google-Extended", // Google Search; Gemini
  "Bingbot", // Bing and Copilot
  "OAI-SearchBot", "ChatGPT-User", "GPTBot", // OpenAI
  "Claude-SearchBot", "Claude-User", "ClaudeBot", // Anthropic
  "PerplexityBot", "Perplexity-User",
  "Applebot", "Applebot-Extended",
  "Amazonbot", "Amzn-SearchBot", "Amzn-User",
  "meta-webindexer", "meta-externalagent", "meta-externalfetcher", "facebookexternalhit", // Meta
  "MistralAI-Index", "MistralAI-User", "MistralAI-Training",
  "DuckDuckBot", "DuckAssistBot",
  "CCBot", // Common Crawl
];

export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: "*", allow: "/" }, { userAgent: CRAWLERS, allow: "/" }], sitemap: `${URL_}/sitemap.xml` };
}
