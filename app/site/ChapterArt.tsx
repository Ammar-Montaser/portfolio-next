"use client";

import { type CSSProperties, useEffect, useState } from "react";
import { TURNS_30 } from "./data";

const FIRST_PITCH = Date.parse("2016-01-01T00:00:00+04:00");
// two wavelengths wider than the numerals, so it can slide by one and loop without a seam
const WAVE = "M-200 0q25-9 50 0t50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0V-200H-200z";

const GLASS = "M281 30v16c0 24 24 30 24 45s-24 21-24 45v16h58v-16c0-24-24-30-24-45s24-21 24-45V30z";

// Specks scattered over an 80 by 70 patch of sand: one near each point of a loose grid, nudged by a fixed
// number sequence, so they look random but come out the same on the server and in the browser.
const GRAINS = (() => {
  const sizes = ["", "", ""];
  let r = 7;
  const next = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (let y = 0; y < 70; y += 2.9) for (let x = 270; x < 350; x += 2.9) sizes[Math.floor(next() ** 1.7 * 3)] += `M${(x + next() * 2.8).toFixed(1)} ${(y + next() * 2.8).toFixed(1)}h.01`;
  return sizes;
})();
const Sand = ({ d }: { d: string }) => <><path d={d} />{GRAINS.map((g, i) => <path key={i} className={`speck speck-${i}`} d={g} />)}</>;

const SAND_TOP = "M270 0q22 1 40 9 18-8 40-9v91h-80z";
const SAND_LOW = "M270 6q26-1 40-13 14 12 40 13v80h-80z";

/** Drawn inside the countdown's svg. `full` is the share of the time that has run out. */
function Hourglass({ full, running }: { full: number; running: boolean }) {
  // both bulbs narrow towards the neck, so the height of the sand goes with the root of what is left
  const top = Math.sqrt(1 - full);
  return (
    <g className="hourglass">
      <clipPath id="top-bulb"><path d="M270 20h80v71h-80z" /></clipPath>
      <clipPath id="sand-top"><path d={SAND_TOP} /></clipPath>
      <clipPath id="sand-low"><path d={SAND_LOW} /></clipPath>
      <clipPath id="glass"><path d={GLASS} /></clipPath>
      <g clipPath="url(#glass)">
        <g clipPath="url(#top-bulb)">
          <g className="count-level" style={{ transform: `translateY(${91 - 57 * top}px)` }}><g clipPath="url(#sand-top)"><Sand d={SAND_TOP} /></g></g>
        </g>
        {running && <path className="stream" d="M310 88v64" />}
        {running && <path className="stream is-fine" d="M308.4 92v60M311.7 90v62" />}
        <g className="count-level" style={{ transform: `translateY(${152 - 57 * (1 - top)}px)` }}>
          <g clipPath="url(#sand-low)"><Sand d={SAND_LOW} /></g>
          {running && [[-12, 9], [11, 8], [-7, 5], [15, 11], [6, 4]].map(([x, y], i) => (
            <circle key={i} className="hop" cx="310" cy="-7" r="1.2" style={{ "--x": `${x}px`, "--y1": `${y}px`, animationDelay: `${i * -0.19}s` } as CSSProperties} />
          ))}
        </g>
      </g>
      <path className="glass" d={GLASS} />
      <path d="M276 19h68a5 5 0 0 1 5 5v4a5 5 0 0 1-5 5h-68a5 5 0 0 1-5-5v-4a5 5 0 0 1 5-5zM276 149h68a5 5 0 0 1 5 5v4a5 5 0 0 1-5 5h-68a5 5 0 0 1-5-5v-4a5 5 0 0 1 5-5z" />
    </g>
  );
}

/** Time left until the 30th birthday. The big 30 fills up from the first pitch in 2016 to the day itself, and the hourglass runs down over the same stretch. */
export function Countdown() {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    let t = 0;
    const tick = () => {
      const ms = Math.max(0, TURNS_30 - Date.now());
      setLeft(Math.ceil(ms / 1000));
      // aim for the next whole second, so it never skips one
      if (ms) t = window.setTimeout(tick, ms % 1000 || 1000);
    };
    tick();
    return () => clearTimeout(t);
  }, []);

  // dashes and an empty 30 until the page is awake, so server and browser agree
  const s = left ?? 0;
  const two = (n: number) => (left === null ? "--" : String(n).padStart(2, "0"));
  const full = left === null ? 0 : 1 - (s * 1000) / (TURNS_30 - FIRST_PITCH);
  const units = [
    ["days", left === null ? "----" : Math.floor(s / 86400).toLocaleString("en")],
    ["hours", two(Math.floor(s / 3600) % 24)],
    ["min", two(Math.floor(s / 60) % 60)],
    ["sec", two(s % 60)],
  ];
  return (
    <div className="chap-art count" role="timer" aria-label="Countdown to my 30th birthday">
      <p className="count-top">Until I turn</p>
      <svg className="count-30" viewBox="0 0 350 172" aria-hidden="true">
        {/* solid numerals, then the part still empty painted over them, so no seam shows where they meet */}
        <clipPath id="thirty"><text x="124" y="160" textAnchor="middle">30</text></clipPath>
        <text className="count-ink" x="124" y="160" textAnchor="middle">30</text>
        <g clipPath="url(#thirty)">
          <g className="count-level" style={{ transform: `translateY(${162 - full * 140}px)` }}><path className="count-wave" d={WAVE} /></g>
        </g>
        <Hourglass full={full} running={s > 0} />
      </svg>
      <dl>
        {units.map(([unit, n]) => <div key={unit}><dt>{unit}</dt><dd><span key={n}>{n}</span></dd></div>)}
      </dl>
    </div>
  );
}

const TAG = "M-46-78h92a26 26 0 0 1 26 26v104a26 26 0 0 1-26 26h-92a26 26 0 0 1-26-26v-104a26 26 0 0 1 26-26z";

/** Army dog tags on camouflage: the Hype mark in front, code behind it. */
export function DogTags() {
  return (
    <div className="chap-art tags">
      <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Two army dog tags, one with the Hype logo and the other with a code symbol">
        <path fill="#7c8450" d="M0 0h400v300H0z" />
        <path fill="#5a6339" d="M-10 40c40-30 78 6 112-14S150-20 196-12s22 50-16 58-44 34-88 30S-10 96-10 40zM262 92c30-26 62-6 92-22s60-8 62 26-30 38-58 40-34 30-70 22-54-42-26-66zM-14 214c30-22 56-4 78 12s60 4 70 34-26 56-66 54-82-6-90-34 0-60 8-66zM232 262c26-16 50 4 82-8s58-18 72 4 14 50-10 54H238c-26-10-28-36-6-50z" />
        <path fill="#c0b283" d="M276-14c22-6 60-8 74 8s-10 30-34 28-30 20-50 8-14-38 10-44zM20 128c20-14 40 2 56-6s38 0 34 18-26 16-42 18-22 14-42 8-24-26-6-38zM330 186c18-10 34 2 52-4s30 8 26 24-24 14-40 16-26 8-40 0-14-28 2-36zM136 262c16-8 30 2 44-2s26 10 20 22-22 10-34 12-26 6-36-4-8-22 6-28z" />
        <path fill="#363d25" d="M150 62c18-10 28 6 46 2s28 12 18 24-28 4-40 10-28 4-34-8 0-22 10-28zM352 118c14-6 34-4 44 6s-4 20-18 18-22 8-34 0-6-20 8-24zM88 196c14-8 24 4 38 0s24 8 18 20-22 8-32 12-24 4-30-6-4-20 6-26zM-6 6c14-6 34-6 40 4s-8 18-20 18-24 2-28-6 0-14 8-16z" />
        <g stroke="#121212" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
          <g transform="translate(268 176) rotate(-13)">
            <path fill="#121212" d={TAG} transform="translate(0 7)" />
            <path fill="#c9cac2" d={TAG} />
            <circle cy="-56" r="7" fill="#363d25" />
            <path fill="none" strokeWidth="9" d="M-14-14-34 8l20 22M30-14 50 8 30 30M16-22 0 38" />
          </g>
          <g transform="translate(134 178) rotate(9)">
            <path fill="#121212" d={TAG} transform="translate(0 7)" />
            <path fill="#f4f4ef" d={TAG} />
            <path fill="none" stroke="#b9bab2" strokeWidth="3" d="M-42-66h84a18 18 0 0 1 18 18v96a18 18 0 0 1-18 18h-84a18 18 0 0 1-18-18v-96a18 18 0 0 1 18-18z" />
            <circle cy="-52" r="7" fill="#363d25" />
            <image href="/hype/mark.webp" x="-51" y="-23" width="102" height="68" />
          </g>
        </g>
        {/* the chain, as a row of beads running through both tags */}
        <g fill="none" strokeLinecap="round">
          <path stroke="#121212" strokeWidth="11" strokeDasharray="0 12" d="M78-20C78 40 98 108 142 126Q198 146 255 121C296 100 322 40 324-20" />
          <path stroke="#e9e9e4" strokeWidth="6.5" strokeDasharray="0 12" d="M78-20C78 40 98 108 142 126Q198 146 255 121C296 100 322 40 324-20" />
        </g>
      </svg>
    </div>
  );
}
