import type { MetadataRoute } from "next";
import { getArticles } from "./site/articles";
import { MOMENTS, STORY } from "./site/data";
import { lastUpdated, URL_, VIDEOS } from "./site/seo";

export const revalidate = 3600;

// Next writes these values into the XML as they are
const xml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pictures = ["/me/ammar.webp", ...MOMENTS.flat().filter((m) => !m.video).map((m) => `/moments/${m.id}.webp`), ...STORY.flatMap((s) => s.img ?? [])];
  return [
    {
      url: URL_,
      lastModified: lastUpdated(await getArticles()),
      images: pictures.map((p) => `${URL_}${p}`),
      videos: VIDEOS.map((v) => ({ title: xml(v.name), description: xml(v.description), thumbnail_loc: v.thumbnail, player_loc: v.embed, duration: v.seconds, publication_date: v.uploaded })),
    },
  ];
}
