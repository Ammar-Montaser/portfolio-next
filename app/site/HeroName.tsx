"use client";

import { useEffect, useRef } from "react";
import { LETTERS } from "./name-letters";

const LINES = ["AMMAR", "MONTASER"];
const W = 1000, H = 560;
const GAP = 13; // between letters
const SEAM = 20; // between the two lines
const REST = 0.54; // where the seam sits, as a share of the height

type Shape = {
  /** left edge and width of every letter, line by line */
  x: number[][];
  w: number[][];
  /** height of the seam between the lines at x */
  seam: (x: number) => number;
  /** sideways lean at height y */
  lean: (y: number) => number;
};

const f = (v: number) => v.toFixed(1);
const clamp = (v: number, a: number, b: number) => Math.min(Math.max(v, a), b);

/** Share a line's width between its letters. */
function fit(raw: number[]) {
  const room = W - GAP * (raw.length - 1);
  const sum = raw.reduce((a, b) => a + b, 0);
  const w = raw.map((r) => (r / sum) * room);
  let at = 0;
  const x = w.map((v) => { const l = at; at += v + GAP; return l; });
  return { x, w };
}

function draw(s: Shape) {
  let d = "";
  LINES.forEach((line, row) => {
    for (let i = 0; i < line.length; i++) {
      const left = s.x[row][i], wide = s.w[row][i];
      for (const c of LETTERS[line[i]].c) {
        for (let k = 0; k < c.length; k += 2) {
          const x = left + c[k] * wide;
          const m = s.seam(x);
          const y = row ? m + SEAM / 2 + c[k + 1] * (H - m - SEAM / 2) : c[k + 1] * (m - SEAM / 2);
          d += (k ? "L" : "M") + f(x + s.lean(y)) + " " + f(y);
        }
        d += "Z";
      }
    }
  });
  return d;
}

const BASE = LINES.map((l) => l.split("").map((c) => LETTERS[c].w));
const still = BASE.map(fit);
const STILL = draw({ x: still.map((l) => l.x), w: still.map((l) => l.w), seam: () => H * REST, lean: () => 0 });

/**
 * The hero name as elastic type. Both lines share one seam, a string that is always swaying:
 * where it dips, the top letters stretch and the bottom ones squash. Letters near the pointer
 * balloon and shove their neighbours, fast moves make everything lean, a tap sends out a ripple.
 */
export default function HeroName() {
  const box = useRef<HTMLHeadingElement>(null);
  const path = useRef<SVGPathElement>(null);

  useEffect(() => {
    const el = box.current!, ink = path.current!;
    const hero = el.closest<HTMLElement>(".hero")!;

    const N = 48; // points along the seam
    const y = new Float32Array(N + 1).fill(0.5), vy = new Float32Array(N + 1);
    const size = BASE.map((l) => l.map(() => 0.25)), speed = BASE.map((l) => l.map(() => 0));
    const mid = still.map((l) => l.x.map((x, i) => x + l.w[i] / 2));
    const to = { x: W / 2, y: H / 2, on: 0 }, at = { x: W / 2, y: H / 2, on: 0 };
    let lean = 0, vlean = 0, raf = 0, last = 0, seen = true;
    const born = performance.now();

    const frame = (now: number) => {
      raf = 0;
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;
      const t = (now - born) / 1000;
      const px = at.x;
      const k = 1 - Math.exp(-dt * 12);
      at.x += (to.x - at.x) * k;
      at.y += (to.y - at.y) * k;
      at.on += (to.on - at.on) * (1 - Math.exp(-dt * 5));
      const idle = 1 - at.on * 0.55;

      // the pointer pushes the seam away from the line it is on
      const push = clamp((H * REST - at.y) / (H * 0.22), -1, 1) * at.on;
      // the string is stiff: at 30 frames a second (a phone saving power) one big step would tear it, so take two
      const steps = dt > 1 / 50 ? 2 : 1, h = dt / steps;
      for (let n = 0; n < steps; n++) {
        for (let i = 0; i <= N; i++) {
          const u = i / N, dx = (u * W - at.x) / 210;
          const goal = REST
            + (Math.sin(u * 5.2 - t * 1.7) * 0.105 + Math.sin(u * 9.1 + t * 1.15) * 0.04) * idle
            + push * 0.23 * Math.exp(-dx * dx);
          const pull = (y[Math.max(i - 1, 0)] + y[Math.min(i + 1, N)] - 2 * y[i]) * 900;
          vy[i] += ((goal - y[i]) * 95 - vy[i] * 8.5 + pull) * h;
        }
        for (let i = 0; i <= N; i++) y[i] = clamp(y[i] + vy[i] * h, 0.16, 0.84);
      }

      // letters spring to their share of the line; one after another on the way in
      const shape = LINES.map((line, row) => fit(line.split("").map((_, i) => {
        const near = (mid[row][i] - at.x) / (row ? 120 : 165);
        const same = row === (at.y > H * REST ? 1 : 0) ? 1 : 0.35;
        const goal = t < 0.05 + i * 0.07 + row * 0.12 ? 0.25
          : 1 + Math.sin(t * 1.45 - i * 0.95 + row * 2.4) * 0.3 * idle + Math.exp(-near * near) * 1.15 * same * at.on;
        speed[row][i] += ((goal - size[row][i]) * 110 - speed[row][i] * 9.5) * dt;
        size[row][i] = Math.max(size[row][i] + speed[row][i] * dt, 0.16);
        return BASE[row][i] * size[row][i];
      })));

      const swing = clamp(((at.x - px) / Math.max(dt, 0.004)) * 0.028, -60, 60) * at.on;
      vlean += ((swing - lean) * 120 - vlean * 9) * dt;
      lean += vlean * dt;

      ink.setAttribute("d", draw({
        x: shape.map((l) => l.x), w: shape.map((l) => l.w),
        seam: (x) => {
          const p = clamp((x / W) * N, 0, N - 0.001), i = Math.floor(p), r = p - i;
          return (y[i] + (y[i + 1] - y[i]) * r) * H;
        },
        lean: (v) => (0.5 - v / H) * lean,
      }));
      if (seen) raf = requestAnimationFrame(frame);
    };
    const wake = () => {
      if (raf || !seen) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      to.x = ((e.clientX - r.left) / r.width) * W;
      to.y = ((e.clientY - r.top) / r.height) * H;
      // full strength on the name, fading out with distance
      const off = Math.hypot(Math.max(-to.x, 0, to.x - W), Math.max(-to.y, 0, to.y - H));
      to.on = clamp(1 - off / 420, 0, 1);
      if (at.on < 0.02) { at.x = to.x; at.y = to.y; }
    };
    const press = (e: PointerEvent) => {
      if ((e.target as Element).closest("a")) return;
      move(e);
      const side = to.y > H * REST ? -1 : 1;
      for (let i = 0; i <= N; i++) {
        const d = ((i / N) * W - to.x) / 90;
        vy[i] += side * 5.5 * Math.exp(-d * d) * to.on;
      }
    };
    const rest = () => { to.on = 0; };
    const up = (e: PointerEvent) => { if (e.pointerType !== "mouse") rest(); };

    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); });
    io.observe(el);
    hero.addEventListener("pointermove", move, { passive: true });
    hero.addEventListener("pointerdown", press, { passive: true });
    hero.addEventListener("pointerleave", rest);
    addEventListener("pointerup", up);
    addEventListener("pointercancel", up);
    wake();
    return () => {
      seen = false;
      cancelAnimationFrame(raf);
      io.disconnect();
      hero.removeEventListener("pointermove", move);
      hero.removeEventListener("pointerdown", press);
      hero.removeEventListener("pointerleave", rest);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", up);
    };
  }, []);

  return (
    <h1 ref={box} className="name">
      <span className="sr">Ammar Montaser</span>
      <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true"><path ref={path} d={STILL} /></svg>
    </h1>
  );
}
