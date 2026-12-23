"use client";

import { useEffect, useState } from "react";
import { TURNS_30 } from "./data";

const FIRST_PITCH = Date.parse("2016-01-01T00:00:00+04:00");
// two wavelengths wider than the numerals, so it can slide by one and loop without a seam
const WAVE = "M-200 0q25-9 50 0t50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0V-200H-200z";

/** Time left until the 30th birthday. The big 30 fills up from the first pitch in 2016 to the day itself. */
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
      <svg className="count-30" viewBox="0 0 340 172" aria-hidden="true">
        {/* solid numerals, then the part still empty painted over them, so no seam shows where they meet */}
        <clipPath id="thirty"><text x="170" y="164" textAnchor="middle">30</text></clipPath>
        <text className="count-ink" x="170" y="164" textAnchor="middle">30</text>
        <g clipPath="url(#thirty)">
          <g className="count-level" style={{ transform: `translateY(${166 - full * 158}px)` }}><path className="count-wave" d={WAVE} /></g>
        </g>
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
