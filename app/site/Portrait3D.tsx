"use client";

import { useEffect, useRef, useState } from "react";

/** The studio portrait as real geometry. Turns slightly with the pointer or by dragging. */
export default function Portrait3D() {
  const host = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let dead = false;
    let stop: (() => void) | undefined;
    // the moving version loads after the page is readable; the still photo stands in until then
    import("./portrait-engine")
      .then((m) => (dead ? undefined : m.mountPortrait(el, () => !dead && setLive(true))))
      .then((fn) => (dead ? fn?.() : (stop = fn)))
      .catch(() => undefined);
    return () => {
      dead = true;
      stop?.();
    };
  }, []);

  return (
    <div ref={host} className={live ? "portrait is-live" : "portrait"}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/me/ammar.webp"
        srcSet="/me/ammar-sm.webp 667w, /me/ammar-md.webp 1080w, /me/ammar.webp 1334w"
        sizes="(max-width: 478px) 92vw, (max-width: 767px) 440px, 600px"
        crossOrigin="anonymous"
        width={1334}
        height={2000}
        alt="Ammar Montaser, founder of Hype, in a white polo with his hand on his chin"
        fetchPriority="high"
        draggable={false}
      />
    </div>
  );
}
