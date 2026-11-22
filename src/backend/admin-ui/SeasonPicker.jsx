"use client";
/**
 * src/backend/admin-ui/SeasonPicker.jsx — THE SEASON CHOOSER (/admin → Season theme).
 *
 * Six picture cards instead of a plain dropdown, so you can see what you are
 * choosing:  Automatic · Spring · Summer · Autumn · Winter · Off
 *
 * Each card is a real radio button (hidden) inside a <label>, so the form
 * saves it like any other field, it works with the keyboard (Tab, then the
 * arrow keys), and no extra JavaScript is needed to track the choice.
 * The chosen card gets an amber outline and a tick.
 *
 * Names, descriptions and the two sample colours on each card come from
 * SEASON_INFO in src/shared/season.js — change them there.
 * The icons are the ICONS table below.
 */
import { CalendarClock, Flower2, Sun, Leaf, Snowflake, CircleOff, Check } from "lucide-react";
import {
  SEASONS,
  SEASON_MODES,
  SEASON_INFO,
  DEFAULT_SEASON_MODE,
  seasonForDate,
} from "@shared/season.js";

const ICONS = {
  auto: CalendarClock,
  spring: Flower2,
  summer: Sun,
  autumn: Leaf,
  winter: Snowflake,
  off: CircleOff,
};

/** The coloured strip at the top of a card. */
function Swatch({ mode }) {
  // "Automatic" shows all four seasons side by side.
  if (mode === "auto") {
    return (
      <span className="flex h-10 overflow-hidden rounded-lg">
        {SEASONS.map((s) => (
          <span
            key={s}
            className="flex-1"
            style={{ background: `linear-gradient(135deg, ${SEASON_INFO[s].swatch[0]}, ${SEASON_INFO[s].swatch[1]})` }}
          />
        ))}
      </span>
    );
  }
  const info = SEASON_INFO[mode];
  return (
    <span
      className="relative block h-10 rounded-lg"
      style={{ background: `linear-gradient(135deg, ${info.swatch[0]}, ${info.swatch[1]})` }}
    >
      {/* a dot in the colour of what falls: blossom pink, snow white … */}
      {info.extra && (
        <span
          className="absolute end-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full ring-2 ring-white/70"
          style={{ background: info.extra }}
        />
      )}
    </span>
  );
}

export default function SeasonPicker({ name, value }) {
  // What is saved, or "Automatic" when nothing has been saved yet.
  const current = SEASON_MODES.includes(value) ? value : DEFAULT_SEASON_MODE;
  // For the "Automatic" card: which season the calendar says it is today.
  const today = SEASON_INFO[seasonForDate()].label;

  return (
    <div role="radiogroup" aria-label="Season" className="grid grid-cols-2 lg:grid-cols-3 gap-3">
      {SEASON_MODES.map((mode) => {
        const info = SEASON_INFO[mode];
        const Icon = ICONS[mode];
        return (
          <label
            key={mode}
            className="group relative block cursor-pointer rounded-2xl border border-line bg-card p-3 transition hover:border-[var(--adm-amber)] has-[:checked]:border-[var(--adm-amber)] has-[:checked]:ring-2 has-[:checked]:ring-[var(--adm-amber)]/40 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--adm-amber)]"
          >
            {/* the real form control — invisible, but still focusable */}
            <input
              type="radio"
              name={name}
              value={mode}
              defaultChecked={mode === current}
              className="peer sr-only"
            />
            <Swatch mode={mode} />
            <span className="mt-3 flex items-center gap-2 text-sm font-semibold text-heading">
              <Icon size={16} className="text-muted" />
              {info.label}
            </span>
            <span className="mt-0.5 block text-xs text-muted">
              {info.hint}
              {mode === "auto" && <> · now: {today}</>}
            </span>
            {/* the tick, shown only on the chosen card */}
            <span className="absolute top-2 end-2 hidden peer-checked:grid place-items-center w-5 h-5 rounded-full bg-[var(--adm-amber)] text-[var(--adm-amber-ink)] shadow">
              <Check size={12} strokeWidth={3} />
            </span>
          </label>
        );
      })}
    </div>
  );
}
