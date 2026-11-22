/**
 * src/backend/analytics/user-agent.js — READ A BROWSER'S "User-Agent" TEXT.
 *
 * Every browser sends a line of text describing itself, for example:
 *   Mozilla/5.0 (Windows NT 10.0; Win64; x64) … Chrome/131.0.0.0 Safari/537.36
 * `parseUserAgent()` turns that into three plain labels for the analytics:
 *   browser : "Chrome", "Firefox", "Safari", "Edge", "Opera", "Samsung Internet" …
 *   os      : "Windows", "Android", "iOS", "macOS", "Linux", "ChromeOS"
 *   device  : "Desktop", "Mobile" or "Tablet"
 * and `bot: true` for crawlers (Googlebot, link-preview fetchers …), which
 * are not counted as visitors.
 *
 * No library — a handful of checks, in a deliberate order (see the notes).
 * To recognise another browser, add a line to BROWSERS; another crawler,
 * extend BOT_RE.
 */

/* Anything matching this is a robot, not a person. */
const BOT_RE =
  /bot|crawl|spider|slurp|preview|fetch|monitor|scan|headless|lighthouse|pagespeed|facebookexternalhit|whatsapp|telegram|discord|slack|curl|wget|python|axios|node-fetch|go-http|java\/|okhttp|postman/i;

/* Browsers, MOST SPECIFIC FIRST. Order matters: Edge, Opera and Samsung
   Internet all also contain the word "Chrome", and Chrome also contains
   "Safari" — so the general names must come last. */
const BROWSERS = [
  ["Edge", /Edg(e|A|iOS)?\//],
  ["Opera", /OPR\/|Opera/],
  ["Samsung Internet", /SamsungBrowser\//],
  ["UC Browser", /UCBrowser\//],
  ["Yandex", /YaBrowser\//],
  ["Firefox", /Firefox\/|FxiOS\//],
  ["Chrome", /Chrome\/|CriOS\//],
  ["Safari", /Safari\//],
];

/* Operating systems. Android before Linux (Android's text contains "Linux"),
   iOS before macOS (an iPad can say "like Mac OS X"). */
const SYSTEMS = [
  ["Windows", /Windows/],
  ["Android", /Android/],
  ["iOS", /iPhone|iPad|iPod/],
  ["macOS", /Mac OS X|Macintosh/],
  ["ChromeOS", /CrOS/],
  ["Linux", /Linux|X11/],
];

/** First label whose pattern matches, or "Other". */
function match(table, ua) {
  for (const [label, re] of table) if (re.test(ua)) return label;
  return "Other";
}

/**
 * @param {string} ua  the User-Agent header
 * @returns {{ browser: string, os: string, device: string, bot: boolean }}
 */
export function parseUserAgent(ua) {
  const text = String(ua || "");
  // No User-Agent at all is never a real browser.
  if (!text || BOT_RE.test(text)) {
    return { browser: "Other", os: "Other", device: "Desktop", bot: true };
  }

  // Device: tablets first (an Android tablet has "Android" but not "Mobile").
  let device = "Desktop";
  if (/iPad|Tablet|PlayBook|Silk/.test(text) || (/Android/.test(text) && !/Mobile/.test(text))) {
    device = "Tablet";
  } else if (/Mobi|iPhone|iPod|Android/.test(text)) {
    device = "Mobile";
  }

  return {
    browser: match(BROWSERS, text),
    os: match(SYSTEMS, text),
    device,
    bot: false,
  };
}
