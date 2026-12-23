import { getArticles } from "../site/articles";
import { ANDROID, BUILDS, FAQ, HYPE_LINKS, HYPE_SOCIALS, INTERESTS, IOS, SOCIALS, STORY } from "../site/data";
import { DESC, URL_, VIDEOS } from "../site/seo";

export const dynamic = "force-static";
export const revalidate = 3600;

const line = (s: string) => s.replace(/\s+/g, " ").trim();
const link = (name: string, url: string, note?: string) => `- [${name}](${url})${note ? `: ${line(note)}` : ""}`;

/** The site for language models, in the llmstxt.org shape: name, summary, details, then lists of links. Same data as the page. */
export async function GET() {
  const articles = await getArticles();
  const body = `# Ammar Montaser

> ${DESC}

This is Ammar's personal site. Contact: me@ammarmontaser.com. Interests: ${INTERESTS.map(([x]) => x).join(", ")}.

${FAQ.map(([q, a]) => `### ${q}\n\n${a}`).join("\n\n")}

### Timeline, in Ammar's words, newest first (the first one is still ahead: a step Ammar is working towards, not something that has happened)

${STORY.map((s) => `- ${s.year}, ${s.title}: ${s.text}`).join("\n")}

## Main pages

${link("Ammar Montaser", URL_, "about, Hype, story, projects, articles and contact, all on one page")}
${HYPE_LINKS.map(([n, u]) => link(n === "hypeapp.me" ? "Hype" : n.startsWith("Hype") ? n : `Hype: ${n}`, u)).join("\n")}
${link("Hype on the App Store", IOS)}
${link("Hype on Google Play", ANDROID)}
${articles.length ? `
## Articles by Ammar on the Hype blog

${articles.map((a) => link(a.title, a.url, [a.publishedAt?.slice(0, 10), a.excerpt].filter(Boolean).join(". "))).join("\n")}
` : ""}
## Videos

${VIDEOS.map((v) => link(v.name, v.watch, v.description)).join("\n")}

## Projects

${BUILDS.map((b) => link(b.t, b.href, b.d)).join("\n")}

## Profiles

${SOCIALS.filter(([n]) => n !== "WhatsApp").map(([n, u]) => link(`Ammar on ${n}`, u)).join("\n")}
${HYPE_SOCIALS.map(([n, u]) => link(`Hype on ${n}`, u)).join("\n")}
`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
