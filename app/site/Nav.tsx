"use client";
import { useEffect, useState } from "react";
import ThemePicker from "./ThemePicker";
import { IOS_LINK } from "./links";

const LINKS = [["About", "#about"], ["Hype", "#hype"], ["Story", "#story"], ["Projects", "#projects"], ["Writing", "#writing"], ["Contact", "#contact"]];

export default function Nav() {
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState(false); // stays true while the menu fades out
  if (open && !shown) setShown(true);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, [open]);
  return (
    <header className="nav">
      <a className="nav-home" href="#top" aria-label="Ammar Montaser, back to top" onClick={() => setOpen(false)}>
        <i>&lt;</i><b>Ammar</b><b className="last">Montaser</b><i className="r">/&gt;</i>
      </a>
      <nav className="nav-links" aria-label="Main">
        {LINKS.map(([t, h]) => <a key={h} href={h}>{t}</a>)}
      </nav>
      <a className="btn btn-y btn-s nav-cta" href={IOS_LINK} target="_blank" rel="noopener">Get Hype</a>
      <button className="nav-menu" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}>
        {open ? "Close" : "Menu"}
      </button>
      {shown && (
        <nav id="menu" className={open ? "sheet" : "sheet is-leaving"} aria-label="Menu" data-lenis-prevent onAnimationEnd={(e) => { if (!open && e.target === e.currentTarget) setShown(false); }}>
          {LINKS.map(([t, h]) => <a key={h} href={h} onClick={() => setOpen(false)}>{t}</a>)}
          <ThemePicker inline />
        </nav>
      )}
    </header>
  );
}
