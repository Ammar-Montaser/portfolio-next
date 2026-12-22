import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

/** Everything that follows the scroll: smooth scrolling, the phone tour and the sideways story. Returns a cleanup. */
export function startScroll(root: HTMLElement, onTour: (progress: number) => void) {
  gsap.registerPlugin(ScrollTrigger);
  const mm = gsap.matchMedia(root);
  // which screen the phone shows follows the scroll at every size and setting
  const steps = ScrollTrigger.create({
    trigger: ".tour",
    start: "top top",
    end: "bottom bottom",
    onUpdate: (s) => onTour(s.progress),
  });

  // Lenis turns itself off for visitors whose device asks for less motion, unless told not to. This site always moves.
  const lenis = new Lenis({ anchors: true, respectReducedMotion: false });
  const tick = (t: number) => lenis.raf(t * 1000);
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);

  const turn = { trigger: ".tour", start: "top bottom", end: "bottom top", scrub: 0.6 };
  const tilt = gsap.context(() => {
    gsap.fromTo(".phone", { rotateY: -30, rotateX: 6 }, { rotateY: 26, rotateX: -3, ease: "none", scrollTrigger: turn });
    gsap.fromTo(".shine", { xPercent: -45 }, { xPercent: 45, ease: "none", scrollTrigger: turn });
  }, root);

  mm.add("(min-width: 900px) and (min-height: 600px)", () => {
    const track = root.querySelector<HTMLElement>(".track")!;
    const dist = () => track.scrollWidth - innerWidth;
    // the story changes height here, so a page opened at a section link has to be put back on that section
    const goal = location.hash ? document.getElementById(location.hash.slice(1)) : null;
    const there = goal && Math.abs(goal.getBoundingClientRect().top - parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)) < 4;
    root.classList.add("is-wide");
    // sticky holds the section; this only sets how long the sideways walk lasts
    const run = root.querySelector<HTMLElement>(".story-run")!;
    const fit = () => (run.style.height = `${dist() + innerHeight}px`);
    fit();
    if (there) goal.scrollIntoView({ behavior: "instant" });
    ScrollTrigger.addEventListener("refreshInit", fit);
    gsap.to(track, { x: () => -dist(), ease: "none", scrollTrigger: { trigger: run, start: "top top", end: "bottom bottom", scrub: 0.5, invalidateOnRefresh: true } });
    return () => {
      ScrollTrigger.removeEventListener("refreshInit", fit);
      run.style.height = "";
      root.classList.remove("is-wide");
    };
  });

  document.fonts.ready.then(() => ScrollTrigger.refresh());
  return () => {
    steps.kill();
    mm.revert();
    tilt.revert();
    gsap.ticker.remove(tick);
    lenis.destroy();
  };
}
