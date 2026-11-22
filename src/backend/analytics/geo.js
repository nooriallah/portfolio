/**
 * src/backend/analytics/geo.js — WHERE IS THE VISITOR? (from request headers)
 *
 * The app itself cannot turn an IP address into a place. The HOSTING PLATFORM
 * does that and passes the answer along as request headers:
 *
 *   Netlify   x-nf-geo   → a small JSON object (base64-encoded) with city,
 *                          country and subdivision (province / state)
 *             x-country  → just the 2-letter country code
 *   Vercel    x-vercel-ip-country / -country-region / -city
 *   Cloudflare cf-ipcountry
 *
 * `readGeo()` tries each of those and returns { country, region, city }.
 * Anything it cannot find is an empty string — which is what you get when
 * the site runs in Docker or with `npm run dev`, where no platform adds
 * these headers. The Analytics page shows those visits as "Unknown".
 *
 * `country` is always a 2-letter code in capitals ("AF", "DE"); the page
 * turns it into a full name.
 */

/** Trim, cap the length, and drop anything that is not ordinary text. */
function clean(value, max = 80) {
  return String(value ?? "")
    .replace(/[\u0000-\u001f<>]/g, "")
    .trim()
    .slice(0, max);
}

/** A valid 2-letter country code in capitals, or "". ("XX"/"T1" = unknown.) */
function countryCode(value) {
  const code = clean(value, 2).toUpperCase();
  return /^[A-Z]{2}$/.test(code) && code !== "XX" ? code : "";
}

/** Netlify's x-nf-geo header → object, or null. It is base64 JSON; plain
    JSON is accepted too in case the format ever changes. */
function parseNetlifyGeo(raw) {
  if (!raw) return null;
  for (const text of [Buffer.from(raw, "base64").toString("utf8"), raw]) {
    try {
      const obj = JSON.parse(text);
      if (obj && typeof obj === "object") return obj;
    } catch {
      /* not JSON in this form — try the next */
    }
  }
  return null;
}

/** Some platforms URL-encode city names ("S%C3%A3o%20Paulo"). */
function decode(value) {
  try {
    return decodeURIComponent(String(value ?? ""));
  } catch {
    return String(value ?? "");
  }
}

/**
 * @param {Headers} headers  the request headers
 * @returns {{ country: string, region: string, city: string }}
 */
export function readGeo(headers) {
  // 1) Netlify — the richest source (country + province + city).
  const nf = parseNetlifyGeo(headers.get("x-nf-geo"));
  if (nf) {
    const country = countryCode(nf.country?.code);
    if (country || nf.city) {
      return {
        country,
        region: clean(nf.subdivision?.name),
        city: clean(nf.city),
      };
    }
  }

  // 2) Single-value headers from the various platforms.
  return {
    country: countryCode(
      headers.get("x-country") ||
        headers.get("x-vercel-ip-country") ||
        headers.get("cf-ipcountry"),
    ),
    region: clean(decode(headers.get("x-vercel-ip-country-region"))),
    city: clean(decode(headers.get("x-vercel-ip-city"))),
  };
}
