"use client";

import { useState } from "react";
import { FILMS } from "./data";
import { track } from "./ga";

/** The two lead projects. YouTube loads only once someone presses play. */
export default function Films() {
  const [playing, setPlaying] = useState<string | null>(null);

  return (
    <ul className="films">
      {FILMS.map((f) => (
        <li key={f.id}>
          <div className="film-screen">
            {playing === f.id ? (
              <iframe src={`https://www.youtube-nocookie.com/embed/${f.id}?autoplay=1&rel=0&playsinline=1`} title={f.t} allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen />
            ) : (
              <button type="button" onClick={() => { setPlaying(f.id); track("video_play", { title: f.t }); }} aria-label={`Play video: ${f.t}, ${f.time}`}>
                <img src={f.img} alt="" width={1280} height={720} loading="lazy" />
                <span className="film-play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z" /></svg></span>
                <span className="film-time" aria-hidden="true">{f.time}</span>
              </button>
            )}
          </div>
          <div className="film-text"><h3>{f.t.split(/(?<=:) /).map((x) => <span key={x}>{x} </span>)}</h3><p>{f.d}</p></div>
        </li>
      ))}
    </ul>
  );
}
