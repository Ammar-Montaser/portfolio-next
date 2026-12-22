"use client";

import { useEffect, useRef, useState } from "react";
import { near } from "./near";
import { onTheme, themeRgb } from "./theme";

const PEOPLE = 6500, HANGOUTS = 600, HOLD = 5200;
const VIEWS = [
  { n: "6,500+", what: "people on Hype", note: "Every dot is one of them." },
  { n: "600+", what: "hangouts created", note: "Dots are better in groups." },
  { n: "4", what: "cities", note: "Say hi if you live in one." },
];
// roughly where they sit on the map, as shares of the stage
const CITIES: [string, number, number][] = [["Cairo", 0.16, 0.4], ["Abu Dhabi", 0.42, 0.69], ["Dubai", 0.655, 0.45], ["Sharjah", 0.87, 0.23]];

/** 600 evenly spaced spots on nested rings, which together make one stadium shape. The caption sits on the pitch
 * when there is room for it, and below the stadium when there is not. Returns x, y pairs, the spacing and which it was. */
function stadium(w: number, h: number): [number[][], number, boolean] {
  const pitch = w * 0.95 - h * 0.93 > 270;
  if (!pitch) h -= 48;
  const W = w * 0.95, H = h * 0.93, flat = Math.abs(W - H), wide = W > H;
  const rings = (gap: number) => {
    const out: [number, number][] = []; // radius of the round ends, length of the ring
    for (let r = Math.min(W, H) / 2 - gap / 2; r > gap * (pitch ? 1.3 : 0.3); r -= gap) out.push([r, 2 * flat + 2 * Math.PI * r]);
    return out;
  };
  let lo = 2, hi = 80;
  for (let n = 0; n < 40; n++) {
    const mid = (lo + hi) / 2;
    if (rings(mid).reduce((a, [, len]) => a + len / mid, 0) > HANGOUTS) lo = mid; else hi = mid;
  }
  const all = rings(lo), total = all.reduce((a, [, len]) => a + len, 0), spots: number[][] = [];
  let sum = 0;
  for (const [r, len] of all) {
    const from = Math.round((sum / total) * HANGOUTS);
    sum += len;
    const n = Math.round((sum / total) * HANGOUTS) - from, arc = Math.PI * r;
    for (let k = 0; k < n; k++) {
      // walk the ring: top edge, right end, bottom edge, left end
      let d = ((k + 0.5) / n) * len, a: number, b: number;
      if (d < flat) { a = d - flat / 2; b = -r; }
      else if ((d -= flat) < arc) { a = flat / 2 + Math.sin(d / r) * r; b = -Math.cos(d / r) * r; }
      else if ((d -= arc) < flat) { a = flat / 2 - d; b = r; }
      else { d -= flat; a = -flat / 2 - Math.sin(d / r) * r; b = Math.cos(d / r) * r; }
      spots.push(wide ? [w / 2 + a, h / 2 + b] : [w / 2 + b, h / 2 + a]);
    }
  }
  return [spots, lo, pitch];
}

/** Where every dot stands in each of the three views. */
function plan(w: number, h: number) {
  const out = VIEWS.map(() => new Float32Array(PEOPLE * 2));
  // people: an even honeycomb, with the column count that leaves the last row fullest
  const ideal = Math.sqrt((PEOPLE * w * 0.866) / h);
  let cols = Math.round(ideal), best = Infinity;
  for (let c = Math.round(ideal * 0.92); c <= ideal * 1.08; c++) {
    const spare = (c - (PEOPLE % c)) % c;
    if (spare < best) { best = spare; cols = c; }
  }
  const rows = Math.ceil(PEOPLE / cols);
  for (let i = 0; i < PEOPLE; i++) {
    const r = Math.floor(i / cols), n = r === rows - 1 ? PEOPLE - r * cols : cols;
    out[0][i * 2] = ((i % cols) + (r % 2 ? 0.75 : 0.25)) * (w / n);
    out[0][i * 2 + 1] = (r + 0.5) * (h / rows);
  }
  // hangouts: small circles of people. Both sides are cut into the same strips, so nobody walks far
  const [spots, gap, pitch] = stadium(w, h);
  const byX = Array.from({ length: PEOPLE }, (_, i) => i).sort((a, b) => out[0][a * 2] - out[0][b * 2]);
  const strips = Math.round(Math.sqrt((HANGOUTS * w) / h));
  spots.sort((a, b) => a[0] - b[0]);
  for (let s = 0; s < strips; s++) {
    const g0 = Math.round((s / strips) * HANGOUTS), g1 = Math.round(((s + 1) / strips) * HANGOUTS);
    const seat = (g: number) => Math.round((g / HANGOUTS) * PEOPLE);
    const crowd = byX.slice(seat(g0), seat(g1)).sort((a, b) => out[0][a * 2 + 1] - out[0][b * 2 + 1]);
    spots.slice(g0, g1).sort((a, b) => a[1] - b[1]).forEach(([cx, cy], k) => {
      const group = crowd.slice(seat(g0 + k) - seat(g0), seat(g0 + k + 1) - seat(g0));
      const face = (i: number) => Math.atan2(out[0][i * 2 + 1] - cy, out[0][i * 2] - cx);
      group.sort((a, b) => face(a) - face(b)).forEach((i, n) => {
        const a = (n / group.length) * Math.PI * 2 - Math.PI;
        out[1][i * 2] = cx + Math.cos(a) * gap * 0.33;
        out[1][i * 2 + 1] = cy + Math.sin(a) * gap * 0.33;
      });
    });
  }
  // cities: split left to right so dots travel to the closest one
  const each = PEOPLE / CITIES.length, R = Math.min(w * 0.118, h * 0.215);
  byX.forEach((i, k) => {
    const [, cx, cy] = CITIES[Math.floor(k / each)], j = k % each;
    const a = j * 2.39996, d = R * Math.sqrt((j + 0.5) / each);
    out[2][i * 2] = cx * w + Math.cos(a) * d;
    out[2][i * 2 + 1] = cy * h + Math.sin(a) * d;
  });
  return { spots: out, pitch };
}

export default function Crowd() {
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const goal = useRef(0);
  const [view, setView] = useState(0);
  const [auto, setAuto] = useState(false);

  // walks through the three views by itself until someone picks one
  useEffect(() => {
    goal.current = view;
    if (!auto) return;
    const id = setTimeout(() => setView((v) => (v + 1) % VIEWS.length), HOLD);
    return () => clearTimeout(id);
  }, [view, auto]);

  useEffect(() => near(stage.current!, () => {
    const el = stage.current!, cv = canvas.current!, ctx = cv.getContext("2d")!;
    const x = new Float32Array(PEOPLE), y = new Float32Array(PEOPLE), vx = new Float32Array(PEOPLE), vy = new Float32Array(PEOPLE);
    const mouse = { x: -1e4, y: -1e4 };
    let spots: Float32Array[] = [], w = 0, h = 0, dot = 2, raf = 0, last = 0, seen = false, picked = false;

    let ink = "#121212";
    const tint = () => { ink = `rgb(${themeRgb("--oy").join(",")})`; if (w) paint(); };
    const paint = () => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = ink;
      ctx.beginPath();
      for (let i = 0; i < PEOPLE; i++) { ctx.moveTo(x[i] + dot, y[i]); ctx.arc(x[i], y[i], dot, 0, 6.2832); }
      ctx.fill();
    };
    const jump = () => {
      const s = spots[goal.current];
      for (let i = 0; i < PEOPLE; i++) { x[i] = s[i * 2]; y[i] = s[i * 2 + 1]; vx[i] = vy[i] = 0; }
      paint();
    };
    const size = () => {
      if (el.clientWidth === w && el.clientHeight === h) return;
      w = el.clientWidth; h = el.clientHeight;
      const d = Math.min(devicePixelRatio, 2);
      cv.width = w * d; cv.height = h * d;
      ctx.setTransform(d, 0, 0, d, 0, 0);
      dot = Math.max(0.85, Math.sqrt((w * h) / PEOPLE) * 0.21);
      const p = plan(w, h);
      spots = p.spots;
      el.dataset.pitch = String(p.pitch);
      jump();
    };
    const frame = (now: number) => {
      raf = 0;
      const dt = Math.min((now - last) / 1000, 1 / 30), t = now / 1000, s = spots[goal.current];
      last = now;
      const reach = Math.min(w, h) * 0.24;
      for (let i = 0; i < PEOPLE; i++) {
        // neighbours drift together, so the shapes stay crisp
        const k = 26 + (i % 17) * 2.4; // some people are always first to arrive
        let ax = (s[i * 2] + Math.sin(t * 0.9 + s[i * 2 + 1] * 0.012) * 1.8 - x[i]) * k - vx[i] * 8.5;
        let ay = (s[i * 2 + 1] + Math.cos(t * 0.8 + s[i * 2] * 0.012) * 1.8 - y[i]) * k - vy[i] * 8.5;
        const dx = x[i] - mouse.x, dy = y[i] - mouse.y, d2 = dx * dx + dy * dy;
        if (d2 < reach * reach) {
          const d = Math.sqrt(d2) + 0.01, f = (1 - d / reach) * 5200;
          ax += (dx / d) * f; ay += (dy / d) * f;
        }
        vx[i] += ax * dt; vy[i] += ay * dt;
        x[i] += vx[i] * dt; y[i] += vy[i] * dt;
      }
      paint();
      if (seen) raf = requestAnimationFrame(frame);
    };
    const wake = () => {
      if (raf || !seen) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };

    size();
    tint();
    const offTheme = onTheme(tint);
    const ro = new ResizeObserver(size);
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      if (!picked) setAuto(seen);
      wake();
    }, { threshold: 0.2 });
    io.observe(el);
    const move = (e: PointerEvent) => { const r = el.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; };
    const away = () => { mouse.x = mouse.y = -1e4; };
    const pick = () => { picked = true; };
    const tabs = el.parentElement!.querySelector(".crowd-tabs")!;
    tabs.addEventListener("click", pick);
    el.addEventListener("pointermove", move, { passive: true });
    el.addEventListener("pointerdown", move, { passive: true });
    el.addEventListener("pointerleave", away);
    el.addEventListener("pointercancel", away);
    return () => {
      seen = false;
      offTheme();
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      tabs.removeEventListener("click", pick);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerdown", move);
      el.removeEventListener("pointerleave", away);
      el.removeEventListener("pointercancel", away);
    };
  }), []);

  return (
    <div className="crowd">
      <div className="crowd-tabs">
        {VIEWS.map((v, i) => (
          <button key={v.n} type="button" aria-pressed={view === i} className={auto && view === i ? "is-timed" : ""} onClick={() => { setAuto(false); setView(i); }}>
            <b>{v.n}</b><span>{v.what}</span>
          </button>
        ))}
      </div>
      <div ref={stage} className={`crowd-stage v${view}`}>
        <canvas ref={canvas} aria-hidden="true" />
        {CITIES.map(([c, l, t]) => <span key={c} className="city" style={{ left: `${l * 100}%`, top: `${t * 100}%` }}>{c}</span>)}
        <p className="crowd-note">{VIEWS[view].note}</p>
      </div>
    </div>
  );
}
