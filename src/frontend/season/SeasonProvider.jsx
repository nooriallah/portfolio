"use client";
/**
 * src/frontend/season/SeasonProvider.jsx — THE ACTIVE SEASON, for every component.
 *
 * The server works out which season the site should wear (src/app/page.jsx,
 * from /admin → Season theme) and passes it in. `useSeason()` then gives any
 * component:
 *
 *   season   "spring" | "summer" | "autumn" | "winter" | null (theme off)
 *   colors   true when the season's colours should be used
 *   effects  true when the moving effect is switched on in the admin
 *   paused   true when THIS VISITOR has paused the moving effect
 *   togglePaused()  the pause button calls this
 *
 * The visitor's pause choice is remembered in their own browser
 * (localStorage key "season-effect"), so it stays paused on their next visit.
 */
import { createContext, useCallback, useContext, useMemo, useSyncExternalStore } from "react";

const SeasonContext = createContext({
  season: null,
  colors: false,
  effects: false,
  paused: false,
  togglePaused: () => {},
});

const STORAGE_KEY = "season-effect";

/* The "store" is one value in the browser's localStorage. These three helpers
   let React read it without a mismatch between the server's HTML and the
   browser (same pattern as ThemeProvider.jsx):
     subscribe      – tell React when the value changes (here, or in another tab)
     readPaused     – the value in the browser
     () => false    – the value on the server, which cannot know: "not paused" */
const listeners = new Set();
function subscribe(callback) {
  listeners.add(callback);
  window.addEventListener("storage", callback);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", callback);
  };
}
function readPaused() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "paused";
  } catch {
    return false; // private mode / storage blocked
  }
}

export function SeasonProvider({ value, children }) {
  const season = value?.name ?? null;
  const colors = Boolean(season) && value?.colors !== false;
  const effects = Boolean(season) && value?.effects !== false;

  const paused = useSyncExternalStore(subscribe, readPaused, () => false);

  // Flip the visitor's choice, remember it, and tell every listener.
  const togglePaused = useCallback(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, readPaused() ? "playing" : "paused");
    } catch {
      /* storage blocked — nothing to remember */
    }
    listeners.forEach((fn) => fn());
  }, []);

  const ctx = useMemo(
    () => ({ season, colors, effects, paused, togglePaused }),
    [season, colors, effects, paused, togglePaused],
  );

  return <SeasonContext.Provider value={ctx}>{children}</SeasonContext.Provider>;
}

export function useSeason() {
  return useContext(SeasonContext);
}
