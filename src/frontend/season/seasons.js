/**
 * src/frontend/season/seasons.js — WHAT EACH SEASON LOOKS LIKE (data only).
 *
 * Three small tables, one entry per season. No logic lives here, so this is
 * the file to open when you want to re-tune a season:
 *
 *   EFFECTS    – the moving effect: what falls (or rises), how many pieces,
 *                how big, how fast, and in which colours.
 *   SCENE_3D   – the colours of the 3D parts of the page (the big wire orb
 *                behind everything, the dotted "terrain" in the hero and the
 *                little plant on the desk).
 *   EFFECT_NAME – the words used in the pause button's tooltip.
 *
 * The page colours themselves (buttons, links, glow) are CSS — see
 * "SEASON THEMES" in src/frontend/styles/globals.css.
 * Which season is active is decided in src/shared/season.js + /admin.
 */

/**
 * THE MOVING EFFECT, per season.
 *   shape     "leaf" | "snow" | "petal" | "mote"   (drawn in SeasonLayer.jsx)
 *   count     how many pieces are on screen (phones show half)
 *   size      [smallest, largest] in pixels
 *   seconds   [fastest, slowest] time to cross the screen — bigger = calmer
 *   sway      [min, max] side-to-side travel in pixels
 *   rises     true = floats UP from the bottom instead of falling
 *   colors    the piece colours, picked at random. `null` = use the colour
 *             set in CSS (snow is white on a dark page, pale blue on a light one)
 */
export const EFFECTS = {
  spring: {
    shape: "petal",
    count: 20,
    size: [12, 23],
    seconds: [13, 24],
    sway: [45, 110],
    colors: ["#f472b6", "#f9a8d4", "#ec4899", "#fda4af", "#e879f9"],
  },
  summer: {
    shape: "mote",
    count: 22,
    size: [4, 9],
    seconds: [15, 30],
    sway: [18, 55],
    rises: true,
    colors: ["#fbbf24", "#fcd34d", "#fb923c", "#fde68a"],
  },
  autumn: {
    shape: "leaf",
    count: 18,
    size: [18, 36],
    seconds: [12, 23],
    sway: [30, 75],
    colors: ["#d97706", "#f59e0b", "#b45309", "#dc2626", "#eab308", "#9a3412"],
  },
  winter: {
    shape: "snow",
    count: 36,
    size: [3, 9],
    seconds: [11, 26],
    sway: [10, 38],
    colors: null,
  },
};

/**
 * 3D COLOURS, per season and per theme (dark / light page).
 *   hero   near / far  – the dotted terrain, close-up and in the distance
 *          core / wire – the small glowing shape and its outline
 *   orb    rim / core  – the big sphere behind the page (edge and centre)
 *          wire        – its wireframe cage and ring
 *   plant  the leaves of the plant on the desk — it changes with the season
 * Any colour left out keeps the site's normal blue.
 */
export const SCENE_3D = {
  spring: {
    dark: {
      hero: { near: "#6ee7b7", far: "#134e4a", core: "#a7f3d0", wire: "#34d399" },
      orb: { rim: "#34d399", core: "#0c2f2a", wire: "#2f9e83" },
      plant: "#f472b6",
    },
    light: {
      hero: { near: "#047857", far: "#b3c7c0", core: "#059669", wire: "#0f766e" },
      orb: { rim: "#059669", core: "#cdebdf", wire: "#7dbfa8" },
      plant: "#ec6fa9",
    },
  },
  summer: {
    dark: {
      hero: { near: "#fdba74", far: "#881337", core: "#fda4af", wire: "#fb7185" },
      orb: { rim: "#fb7185", core: "#3d1220", wire: "#d1546b" },
      plant: "#22c55e",
    },
    light: {
      hero: { near: "#e11d48", far: "#d6c2bd", core: "#f43f5e", wire: "#c2410c" },
      orb: { rim: "#f43f5e", core: "#fbdcd6", wire: "#e8a08f" },
      plant: "#22a559",
    },
  },
  autumn: {
    dark: {
      hero: { near: "#fcd34d", far: "#7c2d12", core: "#fdba74", wire: "#f59e0b" },
      orb: { rim: "#f59e0b", core: "#3a1f0b", wire: "#c7811d" },
      plant: "#e2780c",
    },
    light: {
      hero: { near: "#b45309", far: "#cfc0ac", core: "#d97706", wire: "#9a3412" },
      orb: { rim: "#d97706", core: "#f3e2c4", wire: "#cfa25f" },
      plant: "#d9720a",
    },
  },
  winter: {
    dark: {
      hero: { near: "#a5f3fc", far: "#1e3a8a", core: "#e0f2fe", wire: "#67e8f9" },
      orb: { rim: "#67e8f9", core: "#0b2440", wire: "#4aa8c9" },
      plant: "#cfe6f5",
    },
    light: {
      hero: { near: "#0e7490", far: "#b4c3d1", core: "#0891b2", wire: "#1e40af" },
      orb: { rim: "#0891b2", core: "#d3e8f3", wire: "#86b4cd" },
      plant: "#9fc6dc",
    },
  },
};

/** The 3D colours for a season + theme, or {} when there is no season. */
export function sceneColors(season, theme) {
  return SCENE_3D[season]?.[theme === "light" ? "light" : "dark"] ?? {};
}

/* Words for the pause button: "Pause the falling leaves" … */
export const EFFECT_NAME = {
  spring: "drifting blossom",
  summer: "floating lights",
  autumn: "falling leaves",
  winter: "falling snow",
};
