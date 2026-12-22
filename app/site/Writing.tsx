import "./articles.css";
import type { Article } from "./articles";
import { hypeLink } from "./links";

const SHOWN = 6; // one large card and five rows
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Dubai is UTC+4 all year. Done by hand so the server and every browser write the same text. */
function dubaiDate(iso: string) {
  const d = new Date(Date.parse(iso) + 4 * 3600_000);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

/** Sanity resizes and crops for us. The originals are up to 6000px wide. */
const size = (src: string, w: number, h: number) => `${src}?w=${w}&h=${h}&fit=crop&auto=format&q=75`;

function Cover({ src, widths, ratio, sizes }: { src: string | null; widths: number[]; ratio: number; sizes: string }) {
  const at = (w: number) => size(src!, w, Math.round(w / ratio));
  return (
    <div className="post-pic">
      {src && <img src={at(widths[0])} srcSet={widths.map((w) => `${at(w)} ${w}w`).join(", ")} sizes={sizes} alt="" width={widths[0]} height={Math.round(widths[0] / ratio)} loading="lazy" decoding="async" />}
    </div>
  );
}

function Text({ a }: { a: Article }) {
  return (
    <div className="post-text">
      <p className="post-meta">
        {a.category && <span>{a.category}</span>}
        {a.publishedAt && <time dateTime={a.publishedAt}>{dubaiDate(a.publishedAt)}</time>}
        {a.minutes ? <span>{a.minutes} min read</span> : null}
      </p>
      <h3><a href={hypeLink(a.url, "article")} target="_blank" rel="noopener">{a.title}</a></h3>
      {a.excerpt && <p className="post-sum">{a.excerpt}</p>}
    </div>
  );
}

/** Ammar's posts on the Hype blog, newest first. */
export default function Writing({ articles }: { articles: Article[] }) {
  if (!articles.length) return null;
  const newest = [...articles].sort((a, b) => (Date.parse(b.publishedAt) || 0) - (Date.parse(a.publishedAt) || 0));
  const [first, ...rest] = newest.slice(0, SHOWN);
  return (
    <section id="writing" className="writing">
      <div className="wrap">
        <h2>Things I <span className="mark">wrote</span></h2>
        <div className={rest.length ? "posts" : "posts posts-one"}>
          <article className="post post-lead">
            <Cover src={first.image} widths={[640, 960, 1280]} ratio={16 / 10} sizes="(max-width: 899px) 92vw, 560px" />
            <Text a={first} />
          </article>
          {rest.length > 0 && (
            <ul className="post-list">
              {rest.map((a) => (
                <li key={a.slug}><article className="post">
                  <Cover src={a.image} widths={[160, 320, 480]} ratio={4 / 3} sizes="(max-width: 599px) 96px, 150px" />
                  <Text a={a} />
                </article></li>
              ))}
            </ul>
          )}
          <a className="btn btn-w post-all" href={hypeLink("https://hypeapp.me/blogs", "blog")} target="_blank" rel="noopener">All posts on the Hype blog</a>
        </div>
      </div>
    </section>
  );
}
