export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
/** Pins root's .stage for one screen per .panel. frame(dt, t, p) returns true while it still moves. */
export function pin(root, { step = 1, dwell = 0.6, full = false, scene, frame, resize }) {
  if (innerHeight < 480) return null;                    // very low screens keep the plain, stacked page
  root.classList.add("on");
  const st = root.querySelector(".stage"), panels = [...st.querySelectorAll(".panel")], N = panels.length;
  root.style.height = `calc((100svh - ${full ? "0px" : "var(--hh)"}) * ${1 + (N - 1) * step + dwell})`;
  let now = -1, last = 0, busy = false, until = 0, seen = true;
  const travel = () => st.clientHeight * (N - 1) * step;
  const top = () => root.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(st).top);
  const at = () => clamp((scrollY - top()) / travel(), 0, 1) * (N - 1);
  const show = (i) => { now = i; root.dataset.at = String(i); panels.forEach((p, q) => { p.classList.toggle("now", q === i); p.inert = q !== i; }); scene?.(i); };
  const tick = (ms) => {
    const dt = Math.min(0.05, (ms - last) / 1000); last = ms;
    const p = at(); if (Math.round(p) !== now) show(Math.round(p));
    const more = frame?.(dt, ms / 1000, p);
    if (seen && (more || ms < until)) requestAnimationFrame(tick); else busy = false;
  };
  const wake = () => { until = performance.now() + 500; if (!busy && seen) { busy = true; last = performance.now(); requestAnimationFrame(tick); } };
  addEventListener("scroll", wake, { passive: true });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; root.classList.toggle("seen", seen); if (seen) wake(); }).observe(st);
  new ResizeObserver(() => { resize?.(); wake(); }).observe(st);
  resize?.(); show(Math.round(at()));
  const goTo = (i) => scrollTo({ top: top() + i * step * st.clientHeight + 1, behavior: still() ? "auto" : "smooth" });
  return { goTo, wake, get now() { return now; } };
}
