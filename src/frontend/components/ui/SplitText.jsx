"use client";
/**
 * src/frontend/components/ui/SplitText.jsx — WORD-BY-WORD HEADING REVEAL.
 *
 * Reveals a heading word by word, each word rotating up from slightly behind
 * the page. Split on words rather than characters on purpose: Farsi and other
 * Arabic-script text is shaped within a word, so splitting characters would
 * break the letterforms.
 *
 * Two modes (same idea as ui/Reveal.jsx):
 *  - default      → plays when the heading scrolls into view.
 *  - `immediate`  → plays on first paint with pure CSS, without waiting for
 *                   JavaScript. The hero name uses this.
 *
 * Tweak points:
 *  - gap between words ... the `step` prop (milliseconds)
 *  - speed / start pose ... `.split-word` rules in src/frontend/styles/globals.css
 */
import { useEffect, useRef, useState } from "react";
import useReducedMotion from "../../hooks/useReducedMotion.js";

export default function SplitText({
  text,
  as: Tag = "h2",
  className = "",
  step = 46,
  delay = 0,
  threshold = 0.3,
  immediate = false,
}) {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);
  const reduced = useReducedMotion();

  /* Scroll trigger — skipped for `immediate` (CSS plays it) and reduced motion. */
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

  const value = String(text ?? "");

  /* Reduced motion: the plain heading. */
  if (reduced) {
    return (
      <Tag ref={ref} className={className}>
        {value}
      </Tag>
    );
  }

  const words = value.split(" ");

  /* `data-shown` drives the on-scroll version; `data-immediate` switches the
     words to the first-paint CSS animation instead (see globals.css). */
  return (
    <Tag
      ref={ref}
      data-shown={immediate || shown ? "true" : "false"}
      data-immediate={immediate ? "true" : undefined}
      className={`split-text ${className}`}
    >
      {words.map((word, i) => (
        <span key={`${word}-${i}`}>
          <span
            className="split-word"
            style={{ "--stagger-delay": `${delay + i * step}ms` }}
          >
            {word}
          </span>
          {i < words.length - 1 ? " " : null}
        </span>
      ))}
    </Tag>
  );
}
