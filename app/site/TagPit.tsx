"use client";

// Activities are the ones Hype lists on hypeapp.me

import { useEffect, useRef } from "react";
import type { Body as MatterBody, Constraint as MatterConstraint } from "matter-js";
import { near } from "./near";

const TAGS: [string, string, string][] = [
  ["Padel night", "#f26a21", "#121212"],
  ["Coffee meetup", "var(--y)", "var(--oy)"],
  ["Sunrise hike", "#2bb3a3", "#121212"],
  ["Game night", "#2e7bd1", "#fff"],
  ["Book club", "#7a45b8", "#fff"],
  ["Run club", "#4aa63c", "#121212"],
  ["Movies", "#e5357f", "#fff"],
  ["Paint and sip", "#fff", "#121212"],
  ["Chess and chai", "var(--y)", "var(--oy)"],
  ["Food crawl", "#f26a21", "#121212"],
  ["Photo walk", "#2bb3a3", "#121212"],
  ["Kayaking", "#2e7bd1", "#fff"],
  ["Yoga", "#fff", "#121212"],
  ["Brunch crew", "#e5357f", "#fff"],
  ["Cycling", "#4aa63c", "#121212"],
  ["Cars", "var(--y)", "var(--oy)"],
  ["Hip hop", "#7a45b8", "#fff"],
  ["Golf", "#2bb3a3", "#121212"],
  ["Cooking", "#f26a21", "#121212"],
  ["Founder meetup", "#fff", "#121212"],
  ["Pilates", "#e5357f", "#fff"],
  ["Gaming", "#2e7bd1", "#fff"],
  ["Gardening", "#4aa63c", "#121212"],
  ["Travel", "var(--y)", "var(--oy)"],
];

/** Activity tags with weight: they drop in, stack up and can be thrown around. */
export default function TagPit() {
  const box = useRef<HTMLUListElement>(null);

  useEffect(() => near(box.current!, async () => {
    const { Engine, Bodies, Body, Composite, Constraint } = (await import("matter-js")).default;
    const el = box.current;
    if (!el) return;
    const items = (Array.from(el.children) as HTMLElement[]).filter((e) => e.offsetWidth > 0);
    const engine = Engine.create({ gravity: { x: 0, y: 1, scale: 0.0014 } });
    let W = el.clientWidth;
    const H = el.clientHeight;
    let walls: MatterBody[] = [];
    const build = () => {
      Composite.remove(engine.world, walls);
      const o = { isStatic: true, friction: 0.6 };
      walls = [
        Bodies.rectangle(W / 2, H + 50, W * 3, 100, o),
        Bodies.rectangle(-50, H / 2 - 1000, 100, H + 4000, o),
        Bodies.rectangle(W + 50, H / 2 - 1000, 100, H + 4000, o),
      ];
      Composite.add(engine.world, walls);
    };
    build();
    el.classList.add("is-live");
    let half: number[][] = []; // half sizes, measured here so the frame loop never has to
    const measure = () => { half = items.map((it) => [it.offsetWidth / 2, it.offsetHeight / 2]); };
    measure();
    const bodies = items.map((_, i) => {
      const w = half[i][0] * 2, h = half[i][1] * 2;
      return Bodies.rectangle(
        w / 2 + ((i * 0.381966) % 1) * Math.max(W - w, 1),
        -60 - i * 70,
        w,
        h,
        { chamfer: { radius: 12 }, restitution: 0.32, friction: 0.5, frictionAir: 0.012, angle: ((i % 5) - 2) * 0.16 },
      );
    });

    let raf = 0;
    let on = false;
    let started = false;
    let last = 0;
    const tick = (t: number) => {
      raf = 0;
      if (!on) return;
      const dt = Math.min(t - last || 16, 32);
      last = t;
      Engine.update(engine, dt / 2);
      Engine.update(engine, dt / 2);
      bodies.forEach((b, i) => {
        items[i].style.transform = `translate(${b.position.x - half[i][0]}px, ${b.position.y - half[i][1]}px) rotate(${b.angle}rad)`;
      });
      raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(
      ([e]) => {
        on = e.isIntersecting;
        if (on && !started) {
          started = true;
          Composite.add(engine.world, bodies);
        }
        if (on && !raf) {
          last = performance.now();
          raf = requestAnimationFrame(tick);
        }
      },
      { threshold: 0.15 },
    );
    io.observe(el);

    let grab: { c: MatterConstraint; id: number } | null = null;
    const at = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const down = (e: PointerEvent) => {
      const i = items.indexOf((e.target as HTMLElement).closest("li") as HTMLElement);
      if (i < 0 || grab) return;
      const p = at(e);
      const b = bodies[i];
      const c = Constraint.create({
        pointA: p,
        bodyB: b,
        pointB: { x: p.x - b.position.x, y: p.y - b.position.y },
        stiffness: 0.12,
        damping: 0.08,
        length: 0,
      });
      Composite.add(engine.world, c);
      grab = { c, id: e.pointerId };
    };
    const drag = (e: PointerEvent) => {
      if (grab?.id === e.pointerId) grab.c.pointA = at(e);
    };
    const up = (e: PointerEvent) => {
      if (grab?.id !== e.pointerId) return;
      Composite.remove(engine.world, grab.c);
      grab = null;
    };
    el.addEventListener("pointerdown", down);
    addEventListener("pointermove", drag);
    addEventListener("pointerup", up);
    addEventListener("pointercancel", up);

    const ro = new ResizeObserver(() => {
      if (el.clientWidth === W) return;
      W = el.clientWidth;
      measure();
      build();
      bodies.forEach((b) => {
        if (b.position.x > W - 40) Body.setPosition(b, { x: W - 80, y: b.position.y - 40 });
      });
    });
    ro.observe(el);

    return () => {
      cancelAnimationFrame(raf);
      on = false;
      io.disconnect();
      ro.disconnect();
      el.removeEventListener("pointerdown", down);
      removeEventListener("pointermove", drag);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", up);
      Engine.clear(engine);
      el.classList.remove("is-live");
      items.forEach((it) => (it.style.transform = ""));
    };
  }), []);

  return (
    <ul ref={box} className="pit" aria-label="Things people do on Hype">
      {TAGS.map(([t, bg, fg]) => (
        <li key={t} className="tag" style={{ background: bg, color: fg }}>
          {t}
        </li>
      ))}
    </ul>
  );
}
