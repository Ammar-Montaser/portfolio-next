type Stop = (() => void) | void;

/**
 * Starts something heavy once, shortly before it scrolls into view and in a quiet moment.
 * `start` may return a clean-up, or a promise of one. Returns the clean-up for the lot.
 */
export function near(el: Element, start: () => Stop | Promise<Stop>, margin = 1200) {
  let dead = false;
  let stop: Stop;
  const go = async () => {
    if (dead) return;
    const end = await start();
    if (dead) end?.();
    else stop = end;
  };
  const io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    if ("requestIdleCallback" in window) requestIdleCallback(go, { timeout: 300 });
    else setTimeout(go); // Safari
  }, { rootMargin: `${margin}px 0px` });
  io.observe(el);
  return () => {
    dead = true;
    io.disconnect();
    stop?.();
  };
}
