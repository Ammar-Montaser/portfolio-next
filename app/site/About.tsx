"use client";

import { useEffect, useRef, useState } from "react";
import { BIO, INTERESTS, MOMENTS, SONGS, type Moment } from "./data";
import { ICONS } from "./icons";
import { near as whenNear } from "./near";

/** A silent looping clip. Plays only while it is on screen; a press pauses it. */
function Clip({ m, near }: { m: Moment; near: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  const held = useRef(false); // paused by the visitor, so scrolling must not restart it
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const v = video.current!;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) v.pause();
      else if (!held.current) v.play().catch(() => {});
    }, { threshold: 0.25 });
    io.observe(v);
    return () => io.disconnect();
  }, []);

  const toggle = () => {
    const v = video.current!;
    held.current = !v.paused;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  };

  return (
    <button type="button" className={`shot tall m-${m.id}`} onClick={toggle} aria-label={`${playing ? "Pause" : "Play"} video: ${m.alt}`}>
      <video ref={video} src={`/moments/${m.id}.mp4`} poster={near ? `/moments/${m.id}.webp` : undefined} width={608} height={1080} muted loop playsInline preload="none" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
      <span className="play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d={playing ? "M6 4h4v16H6zM14 4h4v16h-4z" : "M7 4l13 8-13 8z"} /></svg></span>
    </button>
  );
}

/** Spotify's own players. They load only when the visitor gets close, so the first screen stays fast. */
function Songs() {
  const row = useRef<HTMLUListElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      setNear(true);
      io.disconnect();
    }, { rootMargin: "500px 0px" });
    io.observe(row.current!);
    return () => io.disconnect();
  }, []);

  return (
    <div className="music">
      <h3>My favourite songs</h3>
      <ul ref={row} className="songs">
        {SONGS.map((s) => (
          <li key={s.id}>
            {near && <iframe src={`https://open.spotify.com/embed/track/${s.id}`} title={`${s.title} by ${s.artist}, Spotify player`} allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" />}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Who Ammar is, in two paragraphs, nine pictures, a dozen interests and five songs. */
export default function About() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState<Moment | null>(null);
  const shots = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false); // posters have no lazy loading of their own
  useEffect(() => whenNear(shots.current!, () => setNear(true), 700), []);
  const show = (m: Moment) => {
    setOpen(m);
    dialog.current!.showModal();
  };

  return (
    <section id="about" className="moments">
      <div className="wrap">
        <div className="bio">
          <div>
            <h2>About <span className="mark">me</span></h2>
            <ul className="into" aria-label="Interests">{INTERESTS.map(([x, icon]) => <li key={x}><svg viewBox={ICONS[icon][0]} aria-hidden="true"><path d={ICONS[icon][1]} /></svg>{x}</li>)}</ul>
          </div>
          <div>{BIO.map((p) => <p key={p}>{p}</p>)}</div>
        </div>
        <div ref={shots} className="shots">
          {MOMENTS.map((row, i) => (
            <div key={i} className="shots-row">
              {row.map((m) => m.video ? <Clip key={m.id} m={m} near={near} /> : (
                <button key={m.id} type="button" className={`shot m-${m.id}${m.h > m.w ? " tall" : ""}`} onClick={() => show(m)} aria-label={`Open photo: ${m.alt}`}>
                  <img src={`/moments/${m.id}.webp`} alt={m.alt} width={m.w} height={m.h} loading="lazy" />
                </button>
              ))}
            </div>
          ))}
        </div>
        <Songs />
      </div>
      <dialog ref={dialog} className="big" aria-label="Photo" onClick={() => dialog.current!.close()} onClose={() => setOpen(null)}>
        {open && <img src={`/moments/${open.id}.webp`} alt={open.alt} width={open.w} height={open.h} />}
        <button type="button" className="btn btn-y btn-s">Close</button>
      </dialog>
    </section>
  );
}
