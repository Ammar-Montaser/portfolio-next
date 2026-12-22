import Site from "./site/Site";
import { getArticles } from "./site/articles";
import { buildJsonLd } from "./site/seo";

export const revalidate = 3600; // look for new articles once an hour

export default async function Home() {
  const articles = await getArticles();
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(buildJsonLd(articles)).replace(/</g, "\\u003c") }} />
      <Site articles={articles} />
    </>
  );
}
