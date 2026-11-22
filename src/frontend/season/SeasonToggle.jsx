"use client";
/**
 * src/frontend/season/SeasonToggle.jsx — THE VISITOR'S PAUSE BUTTON.
 *
 * A small round button in the bottom corner (opposite the "back to top"
 * arrow) showing the season's icon. One click pauses the falling leaves /
 * snow / blossom / lights; another click brings them back. The choice is
 * remembered in the visitor's browser.
 *
 * Not everyone wants things moving while they read, so the control is always
 * one click away — but it only appears when there is something to pause:
 * a season is active, the effect is on in the admin, and the device has not
 * asked for reduced motion (then nothing moves in the first place).
 *
 * Icons: the ICONS table below. Position / look: the className on <button>
 * (`left-6` keeps it on the left in every language, because the "back to top"
 * arrow is always on the right).
 */
import { Flower2, Leaf, Snowflake, Sun } from "lucide-react";
import useReducedMotion from "@frontend/hooks/useReducedMotion.js";
import { useSeason } from "./SeasonProvider.jsx";
import { EFFECT_NAME } from "./seasons.js";

const ICONS = { spring: Flower2, summer: Sun, autumn: Leaf, winter: Snowflake };

export default function SeasonToggle() {
  const { season, effects, paused, togglePaused } = useSeason();
  const reduced = useReducedMotion();

  if (!season || !effects || reduced) return null;

  const Icon = ICONS[season];
  const label = `${paused ? "Play" : "Pause"} the ${EFFECT_NAME[season]}`;

  return (
    <button
      type="button"
      onClick={togglePaused}
      aria-pressed={!paused}
      aria-label={label}
      title={label}
      className={`season-toggle fixed bottom-6 left-6 z-50 grid place-items-center w-11 h-11 rounded-full border border-line bg-card/85 backdrop-blur shadow-lg transition-all hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
        paused ? "text-faint" : "text-accent"
      }`}
    >
      <Icon size={19} />
      {/* a diagonal line across the icon while the effect is paused */}
      {paused && <span aria-hidden="true" className="absolute w-6 h-0.5 rounded bg-current rotate-45" />}
    </button>
  );
}
