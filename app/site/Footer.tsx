import { HYPE_LINKS, SOCIALS } from "./data";
import { ANDROID_LINK, hypeLink, IOS_LINK } from "./links";
import { ICONS } from "./icons";

const HERE = [["About", "#about"], ["Hype", "#hype"], ["Story", "#story"], ["Projects", "#projects"], ["Writing", "#writing"], ["Questions", "#faq"], ["Contact", "#contact"]];
const ME = [...SOCIALS, ["Email", "mailto:me@ammarmontaser.com"]];

export default function Footer() {
  const half = Math.ceil(HYPE_LINKS.length / 2);
  return (
    <footer className="foot">
      <div className="wrap">
        <div className="foot-grid">
          <div className="foot-me">
            <a className="foot-name" href="#top" aria-label="Ammar Montaser, back to top"><i>&lt;</i>Ammar Montaser<i>/&gt;</i></a>
            <p>Founder of Hype. Software engineer in Dubai.</p>
            <ul className="foot-icons">{ME.map(([n, u]) => <li key={n}><a href={u} {...(n === "Email" ? {} : { target: "_blank", rel: "noopener" })} aria-label={n === "Email" ? "Email Ammar" : `Ammar on ${n}`} title={n}><svg viewBox={ICONS[n][0]} aria-hidden="true"><path d={ICONS[n][1]} /></svg></a></li>)}</ul>
          </div>
          <nav aria-label="On this page">
            <h3>This page</h3>
            <ul>{HERE.map(([t, u]) => <li key={t}><a href={u}>{t}</a></li>)}</ul>
          </nav>
          <nav className="foot-two" aria-label="Hype links">
            <h3>Hype</h3>
            {[HYPE_LINKS.slice(0, half), HYPE_LINKS.slice(half)].map((l, i) => (
              <ul key={i}>{l.map(([t, u]) => <li key={t}><a href={hypeLink(u, "footer")} target="_blank" rel="noopener">{t}</a></li>)}</ul>
            ))}
          </nav>
        </div>
        <div className="foot-end">
          <p>© {new Date().getFullYear()} Ammar Montaser, Dubai</p>
          <p><a href={IOS_LINK} target="_blank" rel="noopener">App Store</a><a href={ANDROID_LINK} target="_blank" rel="noopener">Google Play</a><a href="#top">Back to top</a></p>
        </div>
      </div>
    </footer>
  );
}
