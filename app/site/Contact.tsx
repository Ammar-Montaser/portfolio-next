"use client";
import { FormEvent, useState } from "react";
import { SOCIALS } from "./data";
import { ICONS } from "./icons";
import { track } from "./ga";

export default function Contact() {
  const [state, setState] = useState<"idle" | "busy" | "ok" | "bad">("idle");
  const [note, setNote] = useState<"ok" | "bad" | null>(null); // the last answer, kept while it fades out
  const answer = (ok: boolean) => { setState(ok ? "ok" : "bad"); setNote(ok ? "ok" : "bad"); };
  const send = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    setState("busy");
    try {
      const body = new FormData(form);
      body.append("Content-Type", "application/json");
      const r = await fetch("https://portfolio-server-cztg.onrender.com/message", { method: "POST", body });
      const ok = (await r.json()).success;
      answer(ok);
      if (ok) {
        form.reset();
        track("contact_submit"); // the event only, nothing from the form
      }
    } catch {
      answer(false);
    }
  };
  return (
    <section id="contact" className="contact">
      <div className="wrap contact-grid">
        <div>
          <h2 className="heavy contact-h">Say hi</h2>
          <p className="lead">Building something, investing, hosting, or just down for coffee? Write to me.</p>
          <a className="mail" href="mailto:me@ammarmontaser.com">me@ammarmontaser.com</a>
          <ul className="socials">
            {SOCIALS.map(([t, h]) => <li key={t}><a className="btn btn-w btn-s" href={h} target="_blank" rel="noopener"><svg viewBox={ICONS[t][0]} aria-hidden="true"><path d={ICONS[t][1]} /></svg>{t}</a></li>)}
          </ul>
        </div>
        <form className="form" onSubmit={send}>
          <label>Name <span>optional</span><input name="name" type="text" autoComplete="name" /></label>
          <label>Email <span>optional, if you want a reply</span><input name="email" type="email" autoComplete="email" /></label>
          <label>Message<textarea name="message" rows={5} required /></label>
          <button className="btn btn-k" disabled={state === "busy"}>{state === "busy" ? "Sending" : "Send message"}</button>
          <div aria-live="polite" className="form-note">
            {note && (
              <p key={note} className={state === note ? "" : "is-leaving"} onAnimationEnd={() => { if (state !== note) setNote(null); }}>
                {note === "ok" ? "Message sent. I'll get back to you." : "That didn't send. Try again, or email me directly."}
              </p>
            )}
          </div>
        </form>
      </div>
    </section>
  );
}
