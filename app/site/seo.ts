import type { Article } from "./articles";
import { ANDROID, FAQ, FILMS, HYPE_SOCIALS, IOS, SOCIALS } from "./data";

export const URL_ = "https://ammarmontaser.com";
export const TITLE = "Ammar Montaser | Founder of Hype, the AI hangout app";
export const DESC = "Ammar Montaser is a Dubai-based software engineer and the founder of Hype, the AI hangout app live in Dubai, Abu Dhabi, Sharjah and Cairo.";

/** Day the page's own content last changed. Move it when the copy changes: the sitemap and structured data read it. */
export const PAGE_UPDATED = "2026-12-23";

/** Newest of the page's own date and the articles it lists. */
export const lastUpdated = (articles: Article[]) => new Date(Math.max(...[PAGE_UPDATED, ...articles.map((a) => a.updatedAt)].map((d) => Date.parse(d))));

// The same @ids hypeapp.me uses in its own structured data, so both sites describe one company, one app and one set of posts.
const ME = `${URL_}/#ammar`;
const PAGE = `${URL_}/#page`;
const SITE = `${URL_}/#site`;
const HYPE = "https://hypeapp.me/#organization";

/** When YouTube published each lead video. A film without a date here is left out of the video markup. */
const UPLOADED: Record<string, string> = {
  "4FateBynGmg": "2026-12-22T00:20:56-08:00",
  hKMIp0pz44U: "2026-12-22T00:14:59-08:00",
};

/** The lead videos with the absolute addresses and lengths that structured data and the sitemap need. */
export const VIDEOS = FILMS.filter((f) => UPLOADED[f.id]).map((f) => {
  const [min, sec] = f.time.split(":").map(Number);
  return {
    name: f.t,
    description: f.d,
    seconds: min * 60 + sec,
    duration: `PT${min ? `${min}M` : ""}${sec}S`,
    uploaded: UPLOADED[f.id],
    thumbnail: `${URL_}${f.img}`,
    watch: `https://www.youtube.com/watch?v=${f.id}`,
    embed: `https://www.youtube.com/embed/${f.id}`,
  };
});

const city = (name: string, country: string) => ({ "@type": "City", name, containedInPlace: { "@type": "Country", name: country } });

const POSTS_ON_PAGE = 6; // same as SHOWN in Writing.tsx: markup may only describe what visitors can see

/** Structured data for the page. Expects the articles newest first, as getArticles() returns them. */
export function buildJsonLd(articles: Article[]) {
  const posts = articles.slice(0, POSTS_ON_PAGE).map((a) => ({
    "@type": "BlogPosting",
    "@id": `${a.url}#article`,
    headline: a.title,
    ...(a.excerpt && { description: a.excerpt }),
    url: a.url,
    mainEntityOfPage: a.url,
    ...(a.image && { image: `${a.image}?w=1200` }),
    ...(a.publishedAt && { datePublished: a.publishedAt }),
    dateModified: a.updatedAt,
    ...(a.category && { articleSection: a.category }),
    inLanguage: "en",
    author: { "@id": ME },
    publisher: { "@id": HYPE },
  }));
  const videos = VIDEOS.map((v) => ({
    "@type": "VideoObject",
    "@id": `${v.watch}#video`,
    name: v.name,
    description: v.description,
    thumbnailUrl: v.thumbnail,
    uploadDate: v.uploaded,
    duration: v.duration,
    url: v.watch,
    embedUrl: v.embed,
    publisher: { "@id": HYPE },
  }));

  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", "@id": SITE, url: URL_, name: "Ammar Montaser", inLanguage: "en", publisher: { "@id": ME } },
      {
        "@type": "ProfilePage",
        "@id": PAGE,
        url: URL_,
        name: TITLE,
        description: DESC,
        inLanguage: "en",
        dateModified: lastUpdated(articles).toISOString(),
        isPartOf: { "@id": SITE },
        mainEntity: { "@id": ME },
        hasPart: [{ "@id": `${URL_}/#faq` }, ...videos, ...posts].map((x) => ({ "@id": x["@id"] })),
      },
      {
        "@type": "Person",
        "@id": ME,
        name: "Ammar Montaser",
        givenName: "Ammar",
        familyName: "Montaser",
        url: URL_,
        image: { "@type": "ImageObject", url: `${URL_}/me/ammar.webp`, width: 1334, height: 2000 },
        jobTitle: "Founder",
        description: DESC,
        email: "me@ammarmontaser.com",
        worksFor: { "@id": HYPE },
        homeLocation: city("Dubai", "United Arab Emirates"),
        alumniOf: { "@type": "CollegeOrUniversity", name: "The British University in Egypt" },
        award: "First place, software engineering, Abu Dhabi University, 2022",
        knowsAbout: ["Startups", "Entrepreneurship", "Artificial intelligence", "Software development", "Mobile app development", "Flutter", "Graphic design", "Video editing"],
        sameAs: SOCIALS.filter(([n]) => n !== "WhatsApp").map(([, u]) => u),
      },
      {
        "@type": "Organization",
        "@id": HYPE,
        name: "Hype",
        url: "https://hypeapp.me",
        logo: "https://hypeapp.me/logo.png",
        description: "Hype is the AI hangout app. It helps people meet others nearby, discover places, and find or host real events.",
        founder: { "@id": ME },
        areaServed: [city("Dubai", "United Arab Emirates"), city("Abu Dhabi", "United Arab Emirates"), city("Sharjah", "United Arab Emirates"), city("Cairo", "Egypt")],
        sameAs: HYPE_SOCIALS.map(([, u]) => u),
      },
      {
        "@type": "MobileApplication",
        "@id": "https://hypeapp.me/#app",
        name: "Hype",
        applicationCategory: "SocialNetworkingApplication",
        operatingSystem: "iOS, Android",
        url: "https://hypeapp.me/download",
        installUrl: [IOS, ANDROID],
        publisher: { "@id": HYPE },
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      },
      ...videos,
      ...posts,
      { "@type": "FAQPage", "@id": `${URL_}/#faq`, isPartOf: { "@id": SITE }, about: { "@id": ME }, mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
    ],
  };
}
