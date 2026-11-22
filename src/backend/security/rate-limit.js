/**
 * src/backend/security/rate-limit.js — ATTEMPT LIMITS (server only).
 *
 * Stops one visitor from hammering the two public entry points:
 *   - the admin login      (password guessing)   → src/backend/cms/actions.js
 *   - the contact form     (spam floods)         → src/backend/cms/public-actions.js
 *
 * HOW IT WORKS
 * A small table in memory: for each key (for example "login:1.2.3.4") it keeps
 * a count and the time that count expires. Nothing is written to the database.
 *
 * WHAT THAT MEANS IN PRACTICE
 *   - Docker / `npm start` (one long-running server): the limits are exact.
 *   - Netlify: the site runs as short-lived functions, and each running copy
 *     has its own memory. The limits still slow an attacker down a lot, but
 *     they are "best effort", not a hard guarantee. The contact form therefore
 *     also has a database-backed cap (see public-actions.js) that holds
 *     everywhere.
 *
 * THE NUMBERS (how many tries, how long the lock lasts) are not here — they
 * are the LIMITS constants at the top of actions.js and public-actions.js.
 */
import { headers } from "next/headers";

/* key → { count, resetAt }   (resetAt = time in ms when the count expires) */
const buckets = new Map();

/* Safety valve: if the table ever grows large, drop the expired entries. */
const MAX_KEYS = 5000;
function prune(now) {
  if (buckets.size < MAX_KEYS) return;
  for (const [key, b] of buckets) {
    if (b.resetAt <= now) buckets.delete(key);
  }
}

/** The live bucket for a key, or null when there is none / it has expired. */
function live(key, now) {
  const b = buckets.get(key);
  if (!b) return null;
  if (b.resetAt <= now) {
    buckets.delete(key);
    return null;
  }
  return b;
}

/**
 * Is this key over its limit right now?
 * Returns 0 when it is allowed, otherwise the number of SECONDS left until
 * it may try again.
 */
export function secondsBlocked(key, limit) {
  const now = Date.now();
  const b = live(key, now);
  if (!b || b.count < limit) return 0;
  return Math.max(1, Math.ceil((b.resetAt - now) / 1000));
}

/**
 * Count one attempt against a key. The window (how long counts are kept)
 * starts at the first attempt and is `windowMs` long.
 */
export function addHit(key, windowMs) {
  const now = Date.now();
  prune(now);
  const b = live(key, now);
  if (b) b.count += 1;
  else buckets.set(key, { count: 1, resetAt: now + windowMs });
}

/** Forget a key's count (used after a successful login). */
export function clearHits(key) {
  buckets.delete(key);
}

/**
 * The visitor's IP address for the current request, as a string.
 *   - Netlify puts the real address in "x-nf-client-connection-ip".
 *   - Behind another proxy (nginx, Docker + reverse proxy) it is the first
 *     entry of "x-forwarded-for".
 * Falls back to "unknown" so callers always get a usable key.
 */
export async function clientIp() {
  const h = await headers();
  const direct = h.get("x-nf-client-connection-ip") || h.get("x-real-ip");
  if (direct) return direct.trim();
  const forwarded = h.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return "unknown";
}
