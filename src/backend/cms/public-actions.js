"use server";
/**
 * src/backend/cms/public-actions.js — SERVER ACTIONS USED BY THE PUBLIC SITE.
 *
 * Only one so far: `sendMessage` — saves a contact-form submission into the
 * `messages` table, which you read in /admin → Messages.
 *
 * Runs on the server; the browser never talks to the database directly.
 *
 * Spam protection, in the order it is applied:
 *   1. honeypot field   – a hidden input real people never fill in
 *   2. per-visitor limit – a few messages per IP address per window (in memory)
 *   3. site-wide cap     – a maximum number of messages per hour, counted in
 *                          the database so it holds on every server
 * The numbers for 2 and 3 are the CONTACT_LIMITS constants just below.
 */
import { gt, sql } from "drizzle-orm";
import { getDb, schema } from "@backend/db/index.js";
import {
  secondsBlocked,
  addHit,
  clientIp,
} from "@backend/security/rate-limit.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * CONTACT FORM LIMITS — change the numbers here.
 *   perIp        : messages one IP address may send …
 *   perIpMinutes : … within this many minutes
 *   perHour      : messages the whole site accepts per hour, from everyone.
 *                  A real portfolio gets a handful a day, so this only ever
 *                  triggers during a spam flood.
 */
const CONTACT_LIMITS = { perIp: 3, perIpMinutes: 10, perHour: 40 };

/**
 * Handles the contact form (used with React's useActionState).
 * Returns { ok: true } or { ok: false, error: "..." }.
 *   error "invalid" – a required field is missing or the email is malformed
 *   error "rate"    – too many messages (limits above)
 *   error "server"  – the database could not be reached
 * (Contact.jsx shows the same "could not send" text for all three.)
 */
export async function sendMessage(_prevState, formData) {
  const name = String(formData.get("name") ?? "").trim().slice(0, 200);
  const email = String(formData.get("email") ?? "").trim().slice(0, 200);
  const subject = String(formData.get("subject") ?? "").trim().slice(0, 300);
  const message = String(formData.get("message") ?? "").trim().slice(0, 5000);
  // Honeypot field: real people never fill it, bots do.
  const trap = String(formData.get("website") ?? "");

  if (trap) return { ok: true };
  if (!name || !EMAIL_RE.test(email) || !message) {
    return { ok: false, error: "invalid" };
  }

  // Per-visitor limit: refuse once this IP address has sent its share.
  const ipKey = `contact:${await clientIp()}`;
  if (secondsBlocked(ipKey, CONTACT_LIMITS.perIp) > 0) {
    return { ok: false, error: "rate" };
  }

  try {
    const db = await getDb();

    // Site-wide cap: count the messages saved during the last hour.
    const [{ recent }] = await db
      .select({ recent: sql`count(*)::int` })
      .from(schema.messages)
      .where(gt(schema.messages.createdAt, new Date(Date.now() - 60 * 60 * 1000)));
    if (recent >= CONTACT_LIMITS.perHour) {
      return { ok: false, error: "rate" };
    }

    await db.insert(schema.messages).values({ name, email, subject, message });
    // Saved: count it against this visitor's allowance.
    addHit(ipKey, CONTACT_LIMITS.perIpMinutes * 60 * 1000);
    return { ok: true };
  } catch (err) {
    console.error("[contact] failed to save message", err);
    return { ok: false, error: "server" };
  }
}
