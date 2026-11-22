"use client";
/**
 * src/frontend/components/ui/Reveal.jsx — FADE/SLIDE-IN WRAPPER.
 *
 * Wrap anything in <Reveal> and it eases into place.
 *
 * Two modes:
 *  - default      → plays once, when the element first scrolls into view.
 *  - `immediate`  → plays as soon as the page is painted, with pure CSS, so it
 *                   does NOT wait for JavaScript. Use this for anything on the
 *                   first screen (the hero does).
 *
 * The content is always in the HTML the server sends. How it is hidden and
 * shown lives in src/frontend/styles/globals.css → "Scroll reveals"; that
 * block also guarantees the content appears even if JavaScript is slow,
 * blocked or broken.
 *
 * Tweak points:
 *  - start position of each variant ... the HIDDEN table just below
 *  - speed / easing ................... `.reveal` and `.reveal-now` in globals.css
 *  - per-use delay .................... the `delay` prop (milliseconds)
 *
 * With reduced motion the content is simply present — no travel, no delay.
 */
import { useState, useEffect, useRef } from "react";
import useReducedMotion from "../../hooks/useReducedMotion.js";

/* Where the element starts from before it eases into place. */
const HIDDEN = {
  up: "translate3d(0, 32px, 0)",
  down: "translate3d(0, -32px, 0)",
  left: "translate3d(-32px, 0, 0)",
  right: "translate3d(32px, 0, 0)",
  scale: "scale(0.94)",
  // enters lying slightly back, then straightens up — reads as a card being
  // laid onto the page rather than sliding across it
  tilt: "perspective(900px) translate3d(0, 34px, 0) rotateX(9deg)",
};

export default function Reveal({
  children,
  delay = 0,
  className = "",
  from = "up",
  threshold = 0.15,
  immediate = false,
}) {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);
  const reduced = useReducedMotion();

  /* Scroll trigger: flip `shown` the first time the element is on screen.
     Not needed for `immediate` (CSS plays it) or reduced motion (no motion). */
  useEffect(() => {
    if (reduced || immediate) return;

    const el = ref.current;
    if (!el) return;

    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setShown(true);
          io.unobserve(el);
        }
      },
      { threshold },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reduced, immediate, threshold]);

  const start = HIDDEN[from] ?? HIDDEN.up;

  /* Reduced motion: plain wrapper, nothing moves. */
  if (reduced) {
    return (
      <div ref={ref} className={className}>
        {children}
      </div>
    );
  }

  /* Immediate: a CSS animation (`.reveal-now`) that starts on first paint. */
  if (immediate) {
    return (
      <div
        ref={ref}
        style={{ "--reveal-from": start, "--reveal-delay": `${delay}ms` }}
        className={`reveal-now ${className}`}
      >
        {children}
      </div>
    );
  }

  /* On scroll: `data-reveal` is "out" until the element is seen, then "in".
     globals.css hides the "out" state and transitions to the "in" state. */
  return (
    <div
      ref={ref}
      data-reveal={shown ? "in" : "out"}
      style={{ "--reveal-from": start, transitionDelay: `${delay}ms` }}
      className={`reveal will-change-transform ${className}`}
    >
      {children}
    </div>
  );
}
