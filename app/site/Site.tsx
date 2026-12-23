"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from "react";
import Nav from "./Nav";
import About from "./About";
import { Countdown, DogTags } from "./ChapterArt";
import Contact from "./Contact";
import Portrait3D from "./Portrait3D";
import Crowd from "./Crowd";
import Footer from "./Footer";
import HeroName from "./HeroName";
import Maya from "./Maya";
import Films from "./Films";
import ThemePicker from "./ThemePicker";
import Writing from "./Writing";
import type { Article } from "./articles";
import Moon from "./Moon";
import TagPit from "./TagPit";
import { ICONS } from "./icons";
import { BUILDS, FAQ, FEATURES, HYPE_SOCIALS, STORY } from "./data";
import { ANDROID_LINK, hypeLink, IOS_LINK } from "./links";

const DEPTH = 15;
const CREW: [string, number, number][] = [["explorers", 266, 560], ["creatives", 231, 560], ["soul-keepers", 193, 560], ["thinkers", 220, 560], ["achievers", 248, 560], ["sparks", 257, 560]];

function Icon({ n }: { n: string }) {
  return <span className="b-icon" aria-hidden="true"><svg viewBox={ICONS[n][0]}><path d={ICONS[n][1]} /></svg></span>;
}

export default function Site({ articles }: { articles: Article[] }) {
  const root = useRef<HTMLDivElement>(null);
  const [feature, setFeature] = useState(0);

  useEffect(() => {
    let dead = false;
    let stop: (() => void) | undefined;
    // its own chunk, so the page wakes up before the scroll libraries have arrived
    import("./scroll").then(({ startScroll }) => {
      if (dead) return;
      stop = startScroll(root.current!, (p) => setFeature(Math.min(FEATURES.length - 1, Math.floor(p * FEATURES.length))));
    }).catch(() => undefined);
    return () => {
      dead = true;
      stop?.();
    };
  }, []);

  return (
    <div ref={root} id="top">
      <Nav />
      <ThemePicker />
      <main>
        <section className="hero">
          <HeroName />
          <Portrait3D />
          <div className="hero-copy">
            <p className="hero-lead">I&apos;m the founder of <b className="ink">Hype</b>, the AI hangout app that gets people off their phones and out together.</p>
            <div className="row">
              <a className="btn btn-k" href="#hype">See Hype</a>
              <a className="btn btn-w" href="#story">My story</a>
            </div>
          </div>
        </section>

        <About />

        <section id="hype" className="hype">
          <div className="wrap hype-top">
            <h2><span>Real people.</span> <span>Real plans.</span> <span className="mark">One app.</span></h2>
            <a className="wordmark" href={hypeLink("https://hypeapp.me", "hype-logo")} target="_blank" rel="noopener"><img src="/hype/wordmark.webp" alt="Hype" width={1235} height={666} loading="lazy" /></a>
            <p className="lead">It started as a sketch in my notebook. Now we&apos;re live in Dubai, Abu Dhabi, Sharjah and Cairo.</p>
            <div className="row hype-go">
              <a className="btn btn-y" href={hypeLink("https://hypeapp.me", "hype-visit")} target="_blank" rel="noopener">Visit hypeapp.me</a>
              <a className="btn btn-w" href={hypeLink("https://hypeapp.me/events", "hype-events")} target="_blank" rel="noopener">See events</a>
            </div>
            <Crowd />
          </div>

          <div className="tour">
            <div className="stage">
              <div className="stage-copy">
                {FEATURES.map((x, i) => (
                  <div key={x.id} className={i === feature ? "on" : ""}>
                    <h3>{x.name}<i style={{ color: x.dot }}>.</i></h3>
                    <p>{x.text}</p>
                  </div>
                ))}
              </div>
              <div className="phone-space">
                <div className="glow" style={{ background: FEATURES[feature].dot }} />
                <div className="phone">
                  {/* stacked slices give the body its real 8.75 mm depth when it turns */}
                  {Array.from({ length: DEPTH }, (_, i) => <span key={i} className="slab" aria-hidden="true" style={{ transform: `translateZ(${(-i * 2.4).toFixed(1)}px)` }} />)}
                  <div className="keys" aria-hidden="true"><i className="k-action" /><i className="k-up" /><i className="k-down" /><i className="k-side" /><i className="k-cam" /></div>
                  <div className="face">
                    <div className="screen">
                      {FEATURES.map((x, i) => (
                        <img key={x.id} src={`/hype/${x.id}.webp`} alt={i === feature ? `Hype app, ${x.name} screen` : ""} aria-hidden={i !== feature} width={720} height={1526} loading="lazy" className={i === feature ? "on" : ""} />
                      ))}
                      <span className="shine" aria-hidden="true" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="wrap more">
            <h3>And once you&apos;re in</h3>
            <div className="bento">
              <article className="b-tools">
                <div><h4>One place for the whole plan</h4><p>Everyone who&apos;s coming in one thread, photos from the night, a game for when the table goes quiet, and a ride there.</p></div>
                <img src="/hype/in/tools.webp" alt="Event tools in the Hype app: chat, memory, games and Uber" width={553} height={316} loading="lazy" />
              </article>
              <article className="b-ticket">
                <div><h4>Your ticket&apos;s in the app</h4><p>Show the QR code at the door and you&apos;re checked in.</p></div>
                <img src="/hype/in/ticket.webp" alt="A Hype event ticket with a QR code" width={396} height={728} loading="lazy" />
              </article>
              <a className="b-type" href={hypeLink("https://hypeapp.me/quiz", "hype-quiz")} target="_blank" rel="noopener">
                <div className="b-row"><div><h4>Find your Hype type</h4><p>Twelve quick questions that shape who you match with.</p></div><span className="go">Take the quiz</span></div>
                <div className="crew">{CREW.map(([n, w, h]) => <img key={n} src={`/hype/in/${n}.webp`} alt="" width={w} height={h} loading="lazy" />)}</div>
              </a>
              <article className="b-host">
                <div><h4>Host your own</h4><p>Set the place, the time and who it&apos;s for. Then share it.</p></div>
                <div className="b-screens">
                  <img src="/hype/in/create.webp" alt="Creating an event in the Hype app" width={560} height={1214} loading="lazy" />
                  <img src="/hype/in/live.webp" alt="Hype app message: your event is now live" width={560} height={1214} loading="lazy" />
                </div>
              </article>
              <article className="b-travel"><Icon n="Plane" /><div><h4>Travel mode</h4><p>Meet people in the next city before you land.</p></div></article>
              <article className="b-off"><Icon n="Percent" /><div><h4>Member discounts</h4><p>Money off events and places.</p></div></article>
            </div>
          </div>

          <Maya />

          <div className="wrap pit-wrap">
            <h3>What are you up for? <small>Go on, throw them around.</small></h3>
            <TagPit />
            <div className="get">
              <div className="get-main">
                <h3>Pick one. Then go do it.</h3>
                <p>Hype is free on iPhone and Android.</p>
                <div className="stores">
                  <a href={IOS_LINK} target="_blank" rel="noopener"><img src="/hype/badge_appstore.webp" alt="Download Hype on the App Store" width={1195} height={400} loading="lazy" /></a>
                  <a href={ANDROID_LINK} target="_blank" rel="noopener"><img src="/hype/badge_googleplay.webp" alt="Get Hype on Google Play" width={564} height={168} loading="lazy" /></a>
                </div>
                <div className="follow">
                  <span>Follow Hype</span>
                  <ul>{HYPE_SOCIALS.map(([n, u]) => <li key={n}><a href={u} target="_blank" rel="noopener" aria-label={`Hype on ${n}`}><svg viewBox={ICONS[n][0]} aria-hidden="true"><path d={ICONS[n][1]} /></svg></a></li>)}</ul>
                </div>
              </div>
              <figure className="qr"><img src="/hype/qr.svg" alt="QR code to download Hype" width={160} height={160} loading="lazy" /><figcaption>Scan to download</figcaption></figure>
            </div>
          </div>
        </section>

        <div id="story" className="story-run">
        <section className="story">
          <div className="track">
            <header className="story-head">
              <h2>Ten years to get <span className="mark">here</span></h2>
              <p className="lead">A school pitch, a notebook, a year in the army and two name changes. This is how one idea became Hype, starting with the next step.</p>
            </header>
            <ol>
              {STORY.map((c) => (
                <li key={c.year} className="chap">
                  {c.img && <img src={c.img} alt={c.alt} width={c.w} height={c.h} loading="lazy" />}
                  {c.art === "countdown" && <Countdown />}
                  {c.art === "tags" && <DogTags />}
                  {c.art === "hype" && <div className="chap-art chap-logo"><img src="/hype/wordmark.webp" alt="Hype" width={1235} height={666} loading="lazy" /></div>}
                  <p className="heavy year">{c.year.startsWith("Before ") && <small>Before </small>}{c.year.replace("Before ", "")}</p>
                  <h3>{c.title}</h3>
                  <p>{c.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        </div>

        <section id="projects" className="before">
          <div className="wrap">
            <h2>Things I <span className="mark">built</span></h2>
            <Films />
            <ul className="builds">
              {BUILDS.map((b) => (
                <li key={b.t}><a href={b.href} target="_blank" rel="noopener">
                  <img src={b.img} alt="" width={b.w} height={b.h} loading="lazy" />
                  <h3>{b.t}</h3><p>{b.d}</p>
                </a></li>
              ))}
            </ul>
          </div>
        </section>
        <Writing articles={articles} />
        <section id="faq" className="faq">
          <div className="wrap faq-grid">
            <h2>Quick <span className="mark">answers</span></h2>
            {/* two separate stacks, so opening an answer never leaves a hole next to it */}
            {[FAQ.slice(0, 4), FAQ.slice(4)].map((col, c) => (
              <div key={c}>
                {col.map(([q, a]) => <details key={q}><summary><h3>{q}</h3></summary><p>{a}</p></details>)}
              </div>
            ))}
          </div>
        </section>
        <Moon />
        <Contact />
      </main>
      <Footer />
    </div>
  );
}
