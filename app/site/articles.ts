/** Posts on the Hype blog whose author is Ammar. Read from Sanity's public API, so new ones appear by themselves. */
export type Article = {
  title: string;
  slug: string;
  url: string; // clean canonical address on hypeapp.me, no tracking
  excerpt: string;
  publishedAt: string; // ISO
  updatedAt: string; // ISO
  minutes: number | null;
  image: string | null; // Sanity CDN address without size parameters
  category: string | null;
};

const QUERY = `*[_type == "post" && author->slug.current == "ammar-montaser" && defined(slug.current)] | order(publishedAt desc){
  title, "slug": slug.current, "excerpt": coalesce(excerpt, ""), publishedAt, "updatedAt": _updatedAt,
  "minutes": estimatedReadingTime, "image": image.asset->url, "category": categories[0]->title
}`;

/** Newest first. Returns an empty list when the blog cannot be reached, so the page still renders. */
export async function getArticles(): Promise<Article[]> {
  try {
    const res = await fetch(`https://e5b3fugp.apicdn.sanity.io/v2024-01-01/data/query/production?query=${encodeURIComponent(QUERY)}`, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(8000) });
    if (!res.ok) return [];
    const { result } = (await res.json()) as { result: Omit<Article, "url">[] };
    return result.map((a) => ({ ...a, url: `https://hypeapp.me/blogs/${a.slug}` }));
  } catch {
    return [];
  }
}
