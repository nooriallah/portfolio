/**
 * src/backend/analytics/track.js — RECORD ONE VISIT (server only).
 *
 * Called by POST /api/track (src/app/api/track/route.js), which the public
 * page pings once per page load (src/frontend/components/VisitBeacon.jsx).
 * Saves one row in the `visits` table — see src/backend/db/schema.js for what
 * each column holds.
 *
 * WHAT IS NOT COUNTED (checked in this order):
 *   1. requests that did not come from the site's own page
 *   2. robots / crawlers                      (user-agent.js → bot)
 *   3. you, while logged in to /admin         (so you don't count yourself)
 *   4. visits to localhost / your home network (development and Docker tests)
 *      — set ANALYTICS_TRACK_LOCAL=1 in .env.local to count these while testing
 *   5. more than TRACK_LIMITS.perIp page views from one address in the window
 *
 * PRIVACY: the IP address is used only to (a) apply the limit above and
 * (b) build the anonymous daily `visitor` id. It is never stored.
 *
 * Nothing here may ever break the page: every failure is swallowed and the
 * caller always answers "204 No Content".
 */
import { createHash } from "node:crypto";
import { lt } from "drizzle-orm";
import { getDb, schema } from "@backend/db/index.js";
import { SESSION_COOKIE, verifySessionToken } from "@backend/auth/session-token.js";
import { secondsBlocked, addHit } from "@backend/security/rate-limit.js";
import { parseUserAgent } from "./user-agent.js";
import { readGeo } from "./geo.js";

/**
 * LIMITS — change the numbers here.
 *   perIp / minutes : page views accepted from one IP address per window.
 *                     Generous for a real person, small enough that a script
 *                     cannot fill the table.
 *   keepDays        : visits older than this are deleted automatically.
 */
const TRACK_LIMITS = { perIp: 30, minutes: 10, keepDays: 365 };

/** Text only: trim, cap the length, drop control characters / angle
    brackets. Anything that is not a string (a number, an object …) → "". */
function clean(value, max) {
  if (typeof value !== "string") return "";
  return value
    .replace(/[\u0000-\u001f<>]/g, "")
    .trim()
    .slice(0, max);
}

/** The visitor's IP address (same sources as security/rate-limit.js). */
function ipOf(headers) {
  const direct = headers.get("x-nf-client-connection-ip") || headers.get("x-real-ip");
  if (direct) return direct.trim();
  const forwarded = headers.get("x-forwarded-for");
  return forwarded ? forwarded.split(",")[0].trim() : "unknown";
}

/** True for localhost and private home / office network addresses. */
function isLocalHost(hostname) {
  return (
    hostname === "localhost" ||
    hostname === "[::1]" ||
    /^127\./.test(hostname) ||
    /^10\./.test(hostname) ||
    /^192\.168\./.test(hostname) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(hostname) ||
    hostname.endsWith(".local")
  );
}

/**
 * The page the visitor came from, reduced to its host ("google.com").
 * Returns "" for direct visits and for links from the site itself.
 */
function referrerHost(referrer, ownHost) {
  try {
    const host = new URL(String(referrer)).hostname.replace(/^www\./, "");
    return host && host !== ownHost.replace(/^www\./, "") ? clean(host, 120) : "";
  } catch {
    return "";
  }
}

/**
 * Record a visit from an incoming request. Never throws.
 * @param {Request} request  the POST /api/track request
 */
export async function recordVisit(request) {
  try {
    const headers = request.headers;

    // 1) Only accept pings sent by our own page. Browsers add this header
    //    themselves; a form or script on another website gets "cross-site".
    const site = headers.get("sec-fetch-site");
    if (site && site !== "same-origin") return;

    // 2) Robots are not visitors.
    const ua = headers.get("user-agent") || "";
    const agent = parseUserAgent(ua);
    if (agent.bot) return;

    // 3) Don't count the admin (a valid session cookie = you).
    const cookie = headers.get("cookie") || "";
    const token = cookie.match(new RegExp(`(?:^|;\\s*)${SESSION_COOKIE}=([^;]+)`))?.[1];
    if (token && (await verifySessionToken(token))) return;

    // 4) Skip local development / Docker unless explicitly switched on.
    const host = (headers.get("x-forwarded-host") || headers.get("host") || "").split(",")[0].trim();
    const hostname = host.replace(/:\d+$/, "");
    if (isLocalHost(hostname) && process.env.ANALYTICS_TRACK_LOCAL !== "1") return;

    // 5) Per-address limit (in memory — see security/rate-limit.js).
    const ip = ipOf(headers);
    const ipKey = `track:${ip}`;
    if (secondsBlocked(ipKey, TRACK_LIMITS.perIp) > 0) return;
    addHit(ipKey, TRACK_LIMITS.minutes * 60 * 1000);

    // What the page told us (all optional, all length-capped).
    let body = {};
    try {
      body = (await request.json()) ?? {};
    } catch {
      /* empty or malformed body — record the visit with defaults */
    }
    const path = clean(body.path, 200);

    // Anonymous id for "unique visitors": changes every day, cannot be
    // turned back into an IP address.
    const day = new Date().toISOString().slice(0, 10);
    const visitor = createHash("sha256")
      .update(`${day}|${ip}|${ua}|${process.env.AUTH_SECRET || ""}`)
      .digest("hex")
      .slice(0, 16);

    const db = await getDb();
    await db.insert(schema.visits).values({
      visitor,
      path: path.startsWith("/") ? path : "/",
      referrer: referrerHost(body.referrer, hostname),
      ...readGeo(headers),
      browser: agent.browser,
      os: agent.os,
      device: agent.device,
      language: clean(body.language, 20),
      timezone: clean(body.timezone, 60),
    });

    // Housekeeping: now and then (about 1 visit in 50) delete rows older
    // than keepDays, so the table cannot grow for ever.
    if (Math.random() < 0.02) {
      const cutoff = new Date(Date.now() - TRACK_LIMITS.keepDays * 24 * 60 * 60 * 1000);
      await db.delete(schema.visits).where(lt(schema.visits.createdAt, cutoff));
    }
  } catch (err) {
    // Most likely the `visits` table does not exist yet (run `npm run db:push`).
    // Analytics must never break the public page, so only log it.
    console.error("[analytics] visit not recorded:", err?.cause?.message || err?.message || err);
  }
}
