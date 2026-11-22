"use client";
/**
 * src/frontend/season/SeasonLayer.jsx — THE SEASON'S ATMOSPHERE (decoration only).
 *
 * Two fixed, see-through layers that sit BEHIND the page content and in front
 * of the 3D backdrop, so text and cards are never covered:
 *
 *   1. the glow    – a soft wash of the season's light at the top of the page
 *                    (`.season-glow`, colours in globals.css)
 *   2. the effect  – the pieces that fall or rise: leaves in autumn, snow in
 *                    winter, blossom in spring, warm lights in summer
 *
 * The motion is pure CSS (three nested animations per piece: travel, sway,
 * flutter — see "SEASON THEMES → 3. THE EFFECT" in globals.css). React only
 * places the pieces once. Their positions come from a fixed-seed random
 * generator, so the server and the browser always agree on where they are.
 *
 * It shows nothing when: the season theme is off, the admin switched the
 * effect off, the visitor paused it (SeasonToggle.jsx), or the visitor's
 * device asks for reduced motion (CSS hides it).
 *
 * To re-tune how many pieces, their size, speed or colours: seasons.js → EFFECTS.
 * To redraw a shape: the SHAPES table just below.
 */
import { useMemo } from "react";
import { useSeason } from "./SeasonProvider.jsx";
import { EFFECTS } from "./seasons.js";

/**
 * THE SHAPES — small SVG drawings, 24×24, filled with the piece's own colour
 * (`currentColor`). Each entry is a list so a season can mix several.
 * "snow" and "mote" have no drawing: they are plain round dots made in CSS.
 */
const SHAPES = {
  leaf: [
    // a pointed leaf with a centre vein
    <svg key="pointed" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M12 1.5c4.6 3 7.5 7 7.5 11.2 0 4.4-3.2 7.3-7.5 9.8-4.3-2.5-7.5-5.4-7.5-9.8C4.5 8.5 7.4 4.5 12 1.5z" />
      <path d="M12 5.5v15" stroke="rgba(0,0,0,0.22)" strokeWidth="1" strokeLinecap="round" fill="none" />
    </svg>,
    // a five-point maple-style leaf
    <svg key="maple" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M12 2l2.2 4.6 4.3-1.4-1.2 4.5 4.2 2-4.2 2.3 1 4.2-4.6-1.2L12 22l-1.7-5-4.6 1.2 1-4.2-4.2-2.3 4.2-2-1.2-4.5 4.3 1.4z" />
      <path d="M12 8v13" stroke="rgba(0,0,0,0.2)" strokeWidth="1" strokeLinecap="round" fill="none" />
    </svg>,
  ],
  petal: [
    // a single blossom petal: rounded, with a paler heart
    <svg key="petal" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M12 21c-4.5-2.2-7.5-5.6-7.5-9.6C4.5 6.8 8 4 12 3c4 1 7.5 3.8 7.5 8.4 0 4-3 7.4-7.5 9.6z" />
      <path fill="rgba(255,255,255,0.35)" d="M12 18c-2.4-1.4-4-3.5-4-6 0-2.6 1.7-4.4 4-5.2 2.3.8 4 2.6 4 5.2 0 2.5-1.6 4.6-4 6z" />
    </svg>,
  ],
  // The few large winter pieces are real six-arm flakes; the rest are dots.
  flake: [
    <svg key="flake" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
      <path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7" />
      <path d="M9.5 4.5L12 7l2.5-2.5M9.5 19.5L12 17l2.5 2.5M4 10.5l3.4-.9-.9-3.4M20 13.5l-3.4.9.9 3.4M4 13.5l3.4.9-.9 3.4M20 10.5l-3.4-.9.9-3.4" />
    </svg>,
  ],
};

/** Small repeatable random-number generator: same seed → same numbers, so the
    pieces land in the same places on the server and in the browser. */
function makeRandom(seed) {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Build the list of pieces for one season (position, size, timing, colour). */
function buildPieces(season) {
  const fx = EFFECTS[season];
  if (!fx) return [];
  const rand = makeRandom(season.length * 7919 + season.charCodeAt(0));
  const between = ([min, max], k) => min + (max - min) * k;
  const round = (n) => Math.round(n * 10) / 10;

  return Array.from({ length: fx.count }, (_, i) => {
    // `depth`: 0 = far away (small, slow, faint) … 1 = close (large, fast, clear)
    const depth = rand();
    const size = between(fx.size, depth);
    const seconds = between(fx.seconds, 1 - depth * 0.85);
    // Spread evenly across the width, then nudge, so they never bunch up.
    const x = ((i + rand()) / fx.count) * 100;
    // In winter, about one piece in seven is a drawn snowflake instead of a dot.
    const big = fx.shape === "snow" && i % 7 === 3;
    const shapes = big ? SHAPES.flake : SHAPES[fx.shape];
    return {
      key: i,
      drawing: shapes ? shapes[i % shapes.length] : null,
      style: {
        "--x": `${round(x)}%`,
        "--size": `${round(big ? size * 2.2 : size)}px`,
        "--seconds": `${round(seconds)}s`,
        // a negative delay starts each piece part-way through its journey, so
        // the screen is already populated on the first frame
        "--delay": `${round(-rand() * seconds)}s`,
        "--sway": `${round(between(fx.sway, rand()))}px`,
        "--alpha": round(0.35 + depth * 0.55),
        "--turn": `${Math.round(rand() * 360)}deg`,
        color: fx.colors ? fx.colors[Math.floor(rand() * fx.colors.length)] : undefined,
      },
    };
  });
}

export default function SeasonLayer() {
  const { season, effects, paused } = useSeason();
  const pieces = useMemo(() => (season ? buildPieces(season) : []), [season]);

  if (!season) return null;
  const fx = EFFECTS[season];

  return (
    <div aria-hidden="true" className="season-atmosphere">
      {/* 1. the glow */}
      <div className="season-glow" />

      {/* 2. the moving effect */}
      {effects && !paused && fx && (
        <div className="season-effect" data-shape={fx.shape} data-rises={fx.rises ? "true" : undefined}>
          {pieces.map((p) => (
            <span key={p.key} className="season-piece" style={p.style}>
              <span className="season-piece-sway">
                <span className="season-piece-body">{p.drawing}</span>
              </span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
