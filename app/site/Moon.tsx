"use client";

import { useEffect, useRef } from "react";
import { near } from "./near";
import { onTheme, themeRgb } from "./theme";

const COLORS = ["#ffffff", "#f26a21", "#2bb3a3", "#e5357f", "#5aa2ee"];
const CRATERS = [[-0.35, -0.3, 0.2], [0.3, -0.45, 0.13], [0.15, 0.2, 0.26], [-0.5, 0.35, 0.13], [0.6, 0.12, 0.11], [-0.05, 0.68, 0.12], [-0.08, -0.7, 0.09]];
type Star = { x: number; y: number; c: string; s: number; p: number; at: number };
type Shot = { x0: number; y0: number; cx: number; cy: number; x: number; y: number; hit: boolean; c: string; at: number };
type Bit = { x: number; y: number; vx: number; vy: number; c: string; life: number };

/** Launch something at the moon. Hits plant a flag; misses stay in the sky as stars. */
export default function Moon() {
  const host = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const sight = useRef<HTMLDivElement>(null);
  const launch = useRef<() => void>(() => undefined);

  useEffect(() => near(host.current!, () => {
    const el = host.current!, cv = canvas.current!, ctx = cv.getContext("2d")!;
    let w = 0, h = 0, px = 6, raf = 0, last = 0, seen = false, on = false;
    const moon = { x: 0, y: 0, r: 0 };
    const disc = document.createElement("canvas");
    // stars are stored as fractions of the sky, so they keep their place on resize
    const sky: Star[] = Array.from({ length: 110 }, (_, i) => ({ x: Math.random(), y: Math.random(), c: "#ffffff", s: i % 9 ? 0.5 : 1, p: Math.random() * 7, at: -9e9 }));
    const landed: Star[] = [];
    let flags: { a: number; b: number; c: string; at: number }[] = [];
    let shots: Shot[] = [];
    let bits: Bit[] = [];
    let turn = 0;
    // the moon takes the site's accent, in the shade that reads on black
    let colors = COLORS, glow = "", tone = (k: number) => String(k);
    const tint = () => {
      const c = themeRgb("--yd");
      tone = (k) => `rgb(${c.map((v) => Math.round(v * k)).join(",")})`;
      glow = tone(1);
      colors = [glow, ...COLORS];
    };
    tint();

    const size = () => {
      const ratio = Math.min(devicePixelRatio, 2);
      w = el.clientWidth; h = el.clientHeight;
      cv.width = w * ratio; cv.height = h * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const wide = w >= 768;
      moon.r = wide ? Math.min(w * 0.19, h * 0.33) : Math.min(w * 0.34, h * 0.2);
      moon.x = wide ? Math.min(w * 0.73, w / 2 + 420) : w * 0.6;
      moon.y = wide ? h * 0.47 : h * 0.31;
      if (!wide) {
        // small phones: keep the moon between the nav and the heading
        const top = el.querySelector("h2")!.offsetTop - 14;
        moon.r = Math.min(moon.r, (top - 84) / 2);
        moon.y = Math.min(moon.y, top - moon.r * 1.04);
      }
      px = moon.r / 15;
      const cells = 31;
      disc.width = disc.height = cells;
      const d = disc.getContext("2d")!;
      for (let j = 0; j < cells; j++) for (let i = 0; i < cells; i++) {
        const a = (i - 15) / 15.3, b = (j - 15) / 15.3;
        if (a * a + b * b > 1) continue;
        let c = glow;
        if ((a + 0.28) ** 2 + (b + 0.28) ** 2 > 1.02) c = tone(0.84);
        for (const [q, r, s] of CRATERS) {
          const k = Math.hypot(a - q, b - r);
          if (k < s) c = a - q + b - r < -s * 0.45 ? tone(0.66) : tone(0.81);
        }
        d.fillStyle = c;
        d.fillRect(i, j, 1, 1);
      }
      draw(performance.now(), 0);
    };

    // the aiming sight: replaces the mouse pointer here, shows the next shot's colour, locks on over the moon
    const aim = sight.current!;
    let mx = 0, my = 0;
    const load = () => aim.style.setProperty("--next", colors[turn % colors.length]);
    const place = () => {
      if (!on) return;
      const b = el.getBoundingClientRect();
      aim.style.transform = `translate3d(${mx}px,${my}px,0)`;
      aim.classList.toggle("lock", Math.hypot(mx - b.left - moon.x, my - b.top - moon.y) < moon.r * 0.94);
    };
    const point = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return unpoint();
      mx = e.clientX; my = e.clientY;
      place();
      el.classList.toggle("aiming", !(e.target as Element).closest("button"));
    };
    const unpoint = () => el.classList.remove("aiming");
    const kick = () => {
      load();
      aim.firstElementChild!.getAnimations().forEach((a) => a.cancel());
      aim.firstElementChild!.animate([{ transform: "scale(1)" }, { transform: "scale(1.45) rotate(8deg)", offset: 0.25 }, { transform: "scale(1)" }], { duration: 320, easing: "cubic-bezier(.2,.8,.3,1)" });
    };
    load();

    const plus = (x: number, y: number, s: number, c: string) => {
      ctx.fillStyle = c;
      ctx.fillRect(x - s / 2, y - s * 1.5, s, s * 3);
      ctx.fillRect(x - s * 1.5, y - s / 2, s * 3, s);
    };

    const fire = (x: number, y: number) => {
      const hit = Math.hypot(x - moon.x, y - moon.y) < moon.r * 0.94;
      const x0 = w * (0.3 + Math.random() * 0.25);
      shots.push({ x0, y0: h + 20, cx: x0 + (x - x0) * 0.15, cy: y - h * 0.08, x, y, hit, c: colors[turn++ % colors.length], at: performance.now() });
      kick();
      wake();
    };
    const land = (s: Shot, now: number) => {
      if (s.hit) {
        flags.push({ a: (s.x - moon.x) / moon.r, b: (s.y - moon.y) / moon.r, c: s.c === glow ? "#ffffff" : s.c, at: now });
        flags = flags.slice(-7);
      } else {
        landed.push({ x: s.x / w, y: s.y / h, c: s.c, s: 1, p: Math.random() * 7, at: now });
        if (landed.length > 80) landed.shift();
      }
      for (let i = 0; i < 16; i++) {
        const a = Math.random() * 6.283, v = 40 + Math.random() * 190;
        bits.push({ x: s.x, y: s.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: s.hit ? glow : s.c, life: 1 });
      }
    };

    const draw = (now: number, dt: number) => {
      ctx.clearRect(0, 0, w, h);
      const u = Math.max(2, Math.min(px * 0.42, 5));
      for (const s of sky) {
        ctx.globalAlpha = 0.3 + 0.45 * (0.5 + 0.5 * Math.sin(now / 900 + s.p));
        ctx.fillStyle = s.c;
        ctx.fillRect(s.x * w, s.y * h, u * s.s, u * s.s);
      }
      ctx.globalAlpha = 1;
      for (const s of landed) {
        const pop = Math.max(0, 1 - (now - s.at) / 500);
        plus(s.x * w, s.y * h, u * (1.15 + 0.22 * Math.sin(now / 500 + s.p) + pop * 1.6), s.c);
      }
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(disc, moon.x - moon.r * 1.033, moon.y - moon.r * 1.033, moon.r * 2.066, moon.r * 2.066);
      const f = px * 0.8;
      for (const g of flags) {
        const x = moon.x + g.a * moon.r, y = moon.y + g.b * moon.r, up = Math.min((now - g.at) / 220, 1);
        ctx.fillStyle = "#121212";
        ctx.fillRect(x, y - f * 6 * up, f * 0.8, f * 6 * up);
        ctx.fillStyle = g.c;
        ctx.fillRect(x + f * 0.8, y - f * 6 * up, f * 3.6 * up, f * 2.4);
      }
      shots = shots.filter((s) => {
        const k = (now - s.at) / 950;
        if (k >= 1) return land(s, now), false;
        for (let i = 0; i < 9; i++) {
          const q = Math.max(0, k - i * 0.022), e = 1 - (1 - q) ** 2, m = 1 - e;
          const x = m * m * s.x0 + 2 * m * e * s.cx + e * e * s.x, y = m * m * s.y0 + 2 * m * e * s.cy + e * e * s.y;
          const z = u * (3.4 - i * 0.33);
          ctx.globalAlpha = 1 - i / 9;
          ctx.fillStyle = i ? s.c : "#fff";
          ctx.fillRect(x - z / 2, y - z / 2, z, z);
        }
        ctx.globalAlpha = 1;
        return true;
      });
      bits = bits.filter((b) => {
        b.life -= dt * 1.7;
        b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= 0.97; b.vy *= 0.97;
        if (b.life <= 0) return false;
        ctx.fillStyle = b.c;
        ctx.fillRect(b.x, b.y, u * (0.5 + b.life), u * (0.5 + b.life));
        return true;
      });
    };
    const frame = (now: number) => {
      raf = 0;
      if (!on) return;
      draw(now, Math.min((now - last) / 1000, 0.05));
      last = now;
      raf = requestAnimationFrame(frame);
    };
    const wake = () => {
      if (raf || !on) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const miss = () => {
      for (;;) {
        const x = w * (0.08 + Math.random() * 0.84), y = h * (0.1 + Math.random() * 0.34);
        if (Math.hypot(x - moon.x, y - moon.y) > moon.r * 1.25) return fire(x, y);
      }
    };
    const strike = () => {
      const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * moon.r * 0.7;
      fire(moon.x + Math.cos(a) * r, moon.y + Math.sin(a) * r);
    };
    launch.current = () => (Math.random() < 0.4 ? strike() : miss());
    const click = (e: MouseEvent) => {
      if ((e.target as Element).closest("button")) return;
      const b = el.getBoundingClientRect();
      fire(e.clientX - b.left, e.clientY - b.top);
    };

    const offTheme = onTheme(() => { tint(); load(); size(); });
    const timers: number[] = [];
    const ro = new ResizeObserver(size);
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => {
      on = e.isIntersecting;
      wake();
      if (e.intersectionRatio > 0.45 && !seen) {
        seen = true;
        // the line, acted out: aim, miss, land among the stars, then hit
        [300, 750, 1200].forEach((t) => timers.push(window.setTimeout(miss, t)));
        timers.push(window.setTimeout(strike, 1900));
      }
    }, { threshold: [0, 0.5] });
    io.observe(el);
    el.addEventListener("click", click);
    el.addEventListener("pointermove", point);
    el.addEventListener("pointerleave", unpoint);
    window.addEventListener("scroll", place, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      offTheme();
      ro.disconnect();
      io.disconnect();
      el.removeEventListener("click", click);
      el.removeEventListener("pointermove", point);
      el.removeEventListener("pointerleave", unpoint);
      window.removeEventListener("scroll", place);
    };
  }), []);

  return (
    <section className="moon" ref={host}>
      <canvas ref={canvas} aria-hidden="true" />
      <div className="wrap moon-copy">
        <h2 className="heavy">Aim for<br />the moon.</h2>
        <p>If you miss, you&apos;ll land among the stars.</p>
        <button type="button" className="btn btn-y" onClick={() => launch.current()}>Take a shot</button>
      </div>
      <div className="aim" ref={sight} aria-hidden="true">
        <svg viewBox="-12 -12 24 24" shapeRendering="crispEdges">
          {[0, 90, 180, 270].map((a) => (
            <g key={a} transform={`rotate(${a})`}><g className="aim-c">
              <path className="aim-edge" d="M-10-10h7v4h-3v3h-4z" />
              <path className="aim-in" d="M-9-9h5v2h-3v3h-2z" />
            </g></g>
          ))}
          <path className="aim-edge" d="M-2-4h4v2h2v4h-2v2h-4v-2h-2v-4h2z" />
          <path className="aim-dot" d="M-1-3h2v2h2v2h-2v2h-2v-2h-2v-2h2z" />
        </svg>
      </div>
    </section>
  );
}
