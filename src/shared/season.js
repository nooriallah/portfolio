/**
 * src/shared/season.js — THE FOUR SEASONS (shared by the admin and the site).
 *
 * The public site can "wear" a season: its own colours, a soft glow, and a
 * gentle moving effect (falling leaves, snow, blossom, rising light).
 * Which one is chosen in /admin → Season theme.
 *
 * This file only answers two small questions, and has no visuals in it:
 *   1. Which choices exist?            → SEASON_MODES / SEASON_INFO
 *   2. Which season is it right now?   → seasonForDate() / resolveSeason()
 *
 * Where the visuals live:
 *   colours ............. src/frontend/styles/globals.css  ("SEASON THEMES")
 *   moving effect, 3D ... src/frontend/season/
 *   the admin picker .... src/backend/admin-ui/SeasonPicker.jsx
 *
 * Like everything in src/shared, this file imports nothing from the frontend
 * or the backend.
 */

/* The seasons, in calendar order. */
export const SEASONS = ["spring", "summer", "autumn", "winter"];

/* Every value the admin setting can have:
     "auto" – follow the calendar (see seasonForDate below)
     a season name – always wear that season
     "off"  – no season, the regular blue site */
export const SEASON_MODES = ["auto", ...SEASONS, "off"];

/* What a brand-new site uses before anything is saved in the admin. */
export const DEFAULT_SEASON_MODE = "auto";

/**
 * Names, one-line descriptions and two sample colours for each choice — used
 * by the admin picker. `swatch` is [start, end] of that season's button
 * gradient; keep it in step with the colours in globals.css.
 */
export const SEASON_INFO = {
  auto: { label: "Automatic", hint: "Follows the calendar" },
  spring: { label: "Spring", hint: "Fresh green, drifting blossom", swatch: ["#059669", "#0f766e"], extra: "#f472b6" },
  summer: { label: "Summer", hint: "Warm coral, rising light", swatch: ["#f43f5e", "#ea580c"], extra: "#fbbf24" },
  autumn: { label: "Autumn", hint: "Golden amber, falling leaves", swatch: ["#d97706", "#b93a0e"], extra: "#eab308" },
  winter: { label: "Winter", hint: "Icy blue, soft snow", swatch: ["#0891b2", "#1e40af"], extra: "#bae6fd" },
  off: { label: "Off", hint: "The regular blue site", swatch: ["#3b82f6", "#4f46e5"] },
};

/**
 * WHEN EACH SEASON STARTS — [month, day], months counted 1–12.
 *
 * These are the astronomical seasons of the NORTHERN half of the world, which
 * are also the seasons of the Afghan solar calendar (spring begins at Nawroz,
 * 21 March). To shift a season, change its date here.
 * For a site aimed at the southern half of the world, swap the names
 * (spring ↔ autumn, summer ↔ winter).
 */
const SEASON_STARTS = [
  ["spring", 3, 21],
  ["summer", 6, 22],
  ["autumn", 9, 23],
  ["winter", 12, 22],
];

/** The season on a given date ("spring" | "summer" | "autumn" | "winter"). */
export function seasonForDate(date = new Date()) {
  // Compare as one number: 3 March → 303, 21 March → 321, 22 December → 1222.
  const today = (date.getUTCMonth() + 1) * 100 + date.getUTCDate();
  // 1 January – 20 March is still the winter that began in December.
  let current = "winter";
  for (const [name, month, day] of SEASON_STARTS) {
    if (today >= month * 100 + day) current = name;
  }
  return current;
}

/**
 * Turn the admin setting into the season to show.
 * @param {string} mode  one of SEASON_MODES (anything else counts as the default)
 * @returns {string|null} a season name, or null when the theme is off
 */
export function resolveSeason(mode, date = new Date()) {
  const m = SEASON_MODES.includes(mode) ? mode : DEFAULT_SEASON_MODE;
  if (m === "off") return null;
  return m === "auto" ? seasonForDate(date) : m;
}
