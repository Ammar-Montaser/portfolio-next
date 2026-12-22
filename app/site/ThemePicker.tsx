"use client";
import { KeyboardEvent, PointerEvent, useEffect, useRef, useState } from "react";
import { DEFAULT_ACCENT, onTheme, Theme, theme } from "./theme";

const PRESETS = [["Hype yellow", "#fff700"], ["Orange", "#ff7a2f"], ["Red", "#ff4b4b"], ["Pink", "#ff6ec7"], ["Purple", "#7443ea"], ["Blue", "#1a5cff"], ["Teal", "#1cc8b0"], ["Green", "#4cd964"]];
const clamp = (n: number) => Math.min(1, Math.max(0, n));

/** hue 0-360, saturation and value 0-1 */
function toHex(h: number, s: number, v: number) {
  const f = (n: number) => { const k = (n + h / 60) % 6; return Math.round(255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1)))).toString(16).padStart(2, "0"); };
  return `#${f(5)}${f(3)}${f(1)}`;
}
function toHsv(hex: string): [number, number, number] {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const v = Math.max(r, g, b), c = v - Math.min(r, g, b);
  const h = !c ? 0 : v === r ? ((g - b) / c + 6) % 6 : v === g ? (b - r) / c + 2 : (r - g) / c + 4;
  return [h * 60, v ? c / v : 0, v];
}

/** Light and dark, and any accent colour the visitor likes. Floats in the corner; on phones it sits in the menu (inline). */
export default function ThemePicker({ inline = false }: { inline?: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState<Theme>({ mode: "light", color: DEFAULT_ACCENT });
  const [open, setOpen] = useState(false);
  const [hsv, setHsv] = useState<[number, number, number]>(toHsv(DEFAULT_ACCENT));
  const [text, setText] = useState(DEFAULT_ACCENT);

  useEffect(() => {
    const first = theme();
    setNow(first); setHsv(toHsv(first.color)); setText(first.color);
    return onTheme(() => {
      const { mode, color } = document.documentElement.dataset.mode ? { mode: document.documentElement.dataset.mode as Theme["mode"], color: document.documentElement.style.getPropertyValue("--y") } : first;
      setNow({ mode, color });
    });
  }, []);
  useEffect(() => {
    if (open && inline) root.current?.scrollIntoView({ block: "end", behavior: "smooth" });
    if (!open || inline) return;
    const esc = (e: globalThis.KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); root.current?.querySelector<HTMLElement>(".tp-swatch")?.focus(); } };
    const away = (e: globalThis.PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    addEventListener("keydown", esc);
    addEventListener("pointerdown", away);
    return () => { removeEventListener("keydown", esc); removeEventListener("pointerdown", away); };
  }, [open, inline]);

  const pick = (next: [number, number, number]) => { const c = toHex(...next); setHsv(next); setText(c); theme({ color: c }); };
  const pickHex = (c: string) => { setHsv(toHsv(c)); setText(c); theme({ color: c }); };
  const drag = (e: PointerEvent<HTMLDivElement>) => {
    if (e.type === "pointerdown") e.currentTarget.setPointerCapture(e.pointerId);
    else if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const b = e.currentTarget.getBoundingClientRect();
    pick([hsv[0], clamp((e.clientX - b.left) / b.width), 1 - clamp((e.clientY - b.top) / b.height)]);
  };
  const nudge = (e: KeyboardEvent) => {
    const m = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] } as Record<string, number[]>)[e.key];
    if (!m) return;
    e.preventDefault();
    pick([hsv[0], clamp(hsv[1] + m[0] * 0.04), clamp(hsv[2] + m[1] * 0.04)]);
  };
  const dark = now.mode === "dark";

  return (
    <div className={inline ? "tp-in" : "tp"} ref={root}>
      {open && (
        <div className="tp-panel" data-lenis-prevent role="dialog" aria-label="Theme colour">
          <p className="tp-title">Pick a colour</p>
          <div className="tp-area" style={{ background: `linear-gradient(#0000,#000),linear-gradient(90deg,#fff,hsl(${hsv[0]} 100% 50%))` }} onPointerDown={drag} onPointerMove={drag} onKeyDown={nudge}
            tabIndex={0} role="slider" aria-label="Shade. Arrow keys change it" aria-valuenow={Math.round(hsv[2] * 100)} aria-valuetext={now.color}>
            <i style={{ left: `${hsv[1] * 100}%`, top: `${(1 - hsv[2]) * 100}%`, background: now.color }} />
          </div>
          <input className="tp-hue" type="range" min={0} max={359} value={Math.round(hsv[0])} aria-label="Hue" onChange={(e) => pick([+e.target.value, hsv[1] || 1, hsv[2] || 1])} />
          <ul>
            {PRESETS.map(([n, c]) => <li key={c}><button type="button" aria-label={n} title={n} aria-pressed={now.color === c} style={{ background: c }} onClick={() => pickHex(c)} /></li>)}
          </ul>
          <div className="tp-row">
            <input value={text} aria-label="Colour code" spellCheck={false} maxLength={7} onFocus={(e) => e.target.select()} onChange={(e) => {
              const v = e.target.value.trim(), c = (v.startsWith("#") ? v : `#${v}`).toLowerCase();
              setText(v);
              if (/^#[0-9a-f]{6}$/.test(c)) { setHsv(toHsv(c)); theme({ color: c }); }
            }} />
            <button type="button" onClick={() => { setHsv(toHsv(DEFAULT_ACCENT)); setText(DEFAULT_ACCENT); theme({ color: null, mode: null }); }}>Reset</button>
          </div>
        </div>
      )}
      <div className="tp-bar">
        {inline && <b>Theme</b>}
        <button type="button" className="tp-mode" aria-label={dark ? "Switch to light mode" : "Switch to dark mode"} title={dark ? "Light mode" : "Dark mode"} onClick={() => theme({ mode: dark ? "light" : "dark" })}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            {dark
              ? <><circle cx="12" cy="12" r="4.6" fill="currentColor" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></>
              : <path d="M20.5 14.6A9 9 0 0 1 9.4 3.5a9 9 0 1 0 11.1 11.1z" fill="currentColor" />}
          </svg>
        </button>
        <button type="button" className="tp-swatch" aria-label="Change the site's colour" title="Change colour" aria-expanded={open} onClick={() => setOpen(!open)}><i /></button>
      </div>
    </div>
  );
}
