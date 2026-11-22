/**
 * src/app/api/track/route.js
 *
 * POST /api/track — the public page calls this once per page load to record
 *                   a visit for /admin → Analytics.
 *
 * It is deliberately "write-only": it always answers 204 (No Content) and
 * never returns any data, whether the visit was counted or skipped.
 * All the logic (what is counted, what is skipped, privacy) lives in
 * src/backend/analytics/track.js — read the header comment there.
 *
 * This route is public on purpose (visitors are not logged in), so it is NOT
 * in the matcher list of src/proxy.js. robots.txt already keeps crawlers out
 * of /api.
 */
import { recordVisit } from "@backend/analytics/track.js";

export async function POST(request) {
  await recordVisit(request);
  return new Response(null, { status: 204 });
}
