"use client";

import { useEffect, useRef, useState } from "react";
import { onTheme, theme } from "./theme";
import { near } from "./near";
import { ICONS } from "./icons";
import { hypeLink } from "./links";

// Maya's own interface from hypeapp.me/maya: the same orb shader, bubbles and sample exchange
const LINES = [
  { from: "you", text: "Somewhere quiet to work from near JLT?" },
  { from: "maya", text: "There's a calm little café 6 minutes away. Quiet until 6pm, fast Wi-Fi and plenty of plugs." },
  { from: "you", text: "Anyone else going?" },
  { from: "maya", text: "There's a co-work hangout there on Wednesday, and 3 people are going. Want in?" },
];
const MAYA = "https://hypeapp.me/maya";

export default function Maya() {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [shown, setShown] = useState(0);
  const [typing, setTyping] = useState(false);

  useEffect(() => near(box.current!, async () => {
    const { createOrb, synthLevel } = await import("./maya-orb");
    if (!canvas.current || !box.current) return;
    const timers: number[] = [];
    const later = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms));
    const orb = createOrb(canvas.current, { light: theme().mode === "light" });
    const offTheme = onTheme(() => orb.setLight(document.documentElement.dataset.mode !== "dark"));
    orb.setSource(() => ({ level: orb.getState() === "speaking" ? synthLevel(0.8) : 0, bands: null }));
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      let at = 400;
      LINES.forEach((l, i) => {
        if (l.from === "maya") {
          later(at, () => { setTyping(true); orb.setState("thinking"); });
          at += 1000;
        }
        later(at, () => {
          setTyping(false);
          setShown((n) => Math.max(n, i + 1));
          orb.setState(l.from === "maya" ? "speaking" : "listening");
        });
        at += l.from === "maya" ? 2000 : 1100;
      });
      later(at, () => orb.setState("idle"));
    }, { threshold: 0.35 });
    io.observe(box.current);
    return () => {
      io.disconnect();
      timers.forEach(clearTimeout);
      offTheme();
      orb.destroy();
    };
  }), []);

  return (
    <div className="wrap maya" id="maya">
      <div className="maya-copy">
        <h3>Plans, sorted. <span className="mark">Just ask Maya.</span></h3>
        <p>Maya is Hype&apos;s AI agent. Tell her what you&apos;re in the mood for, in English or Arabic, and she finds real places and events near you.</p>
        <a className="btn btn-y" href={hypeLink(MAYA, "maya-try")} target="_blank" rel="noopener">
          <svg viewBox={ICONS.Mic[0]} aria-hidden="true"><path d={ICONS.Mic[1]} /></svg>Try Maya
        </a>
      </div>
      <div className="maya-ui" ref={box}>
        <div className="maya-orb">
          <canvas ref={canvas} aria-hidden="true" />
          <a className="say say-a" href={hypeLink(MAYA, "maya-cafe")} target="_blank" rel="noopener">“A quiet cafe to work from”</a>
          <a className="say say-b" href={hypeLink(MAYA, "maya-padel")} target="_blank" rel="noopener">“Where can I play padel?”</a>
        </div>
        <div className="chat">
          {LINES.map((l, i) => <p key={i} className={`bub ${l.from === "you" ? "you" : "her"}${i < shown ? " on" : ""}`}><span className="sr">{l.from === "you" ? "You: " : "Maya: "}</span>{l.text}</p>)}
          <p className={typing ? "bub maya-typing on" : "bub maya-typing"} aria-hidden="true" style={{ gridRow: shown + 1 }}><i /><i /><i /></p>
        </div>
      </div>
    </div>
  );
}
