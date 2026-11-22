"use client";
/**
 * src/frontend/components/VisitBeacon.jsx — VISIT COUNTER PING (renders nothing).
 *
 * Mounted once in Site.jsx. When the public page has loaded it sends ONE small
 * request to /api/track, which records the visit for /admin → Analytics.
 *
 * What it sends (nothing personal, no cookie):
 *   path      – which page ("/")
 *   referrer  – the page the visitor came from, if any (e.g. a Google result)
 *   language  – the browser's language ("en-US")
 *   timezone  – the browser's time zone ("Asia/Kabul")
 * The server adds the country / city, browser and device on its own
 * (src/backend/analytics/track.js) and decides whether the visit counts.
 *
 * The request is "fire and forget": if it fails, the visitor never notices.
 * To switch visitor tracking off completely, remove <VisitBeacon /> from Site.jsx.
 */
import { useEffect } from "react";

/* Guard so a page load is counted once even if React mounts the component
   twice (it does that on purpose in development). */
let sent = false;

export default function VisitBeacon() {
  useEffect(() => {
    if (sent) return;
    sent = true;

    try {
      const body = JSON.stringify({
        path: window.location.pathname,
        referrer: document.referrer || "",
        language: navigator.language || "",
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "",
      });
      // keepalive lets the request finish even if the visitor leaves at once.
      fetch("/api/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: true,
      }).catch(() => {});
    } catch {
      /* analytics must never break the page */
    }
  }, []);

  return null;
}
