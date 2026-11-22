/**
 * src/backend/analytics/report.js — THE NUMBERS FOR /admin → Analytics.
 *
 * `getAnalytics(days)` reads the `visits` table and returns everything the
 * Analytics page shows, for the last `days` days (including today):
 *
 *   totals      visitors, page views and countries in the period, plus today
 *   daily       one entry per day (oldest first, days with no visits = 0)
 *   countries, cities, browsers, systems, devices,
 *   referrers, languages, timezones
 *               "top" lists: [{ label, views, visitors }]
 *   recent      the latest individual visits
 *
 * "Visitors" = different people per day (the anonymous daily id from
 * track.js). Someone who comes back the next day is counted again, because
 * the id deliberately cannot follow a person across days.
 *
 * If the `visits` table has not been created yet it returns
 * { missingTable: true } so the page can explain how to create it.
 *
 * Tweak points:
 *   REPORT_TIME_ZONE – which clock decides where one day ends and the next
 *                      begins in the daily chart and in "today"
 *   TOP_ROWS         – how many rows each "top" list shows
 *   RECENT_ROWS      – how many rows the "latest visits" table shows
 */
import { sql, desc } from "drizzle-orm";
import { getDb, schema } from "@backend/db/index.js";

/* Days are cut at midnight in THIS time zone (an IANA name). */
export const REPORT_TIME_ZONE = "Asia/Kabul";
const TOP_ROWS = 8;
const RECENT_ROWS = 15;

/* The periods offered by the page's "7 / 30 / 90 days" switch. */
export const PERIODS = [7, 30, 90];

const v = schema.visits;

/* REPORT_TIME_ZONE written into the SQL as a quoted literal. It is a constant
   from this file (never visitor input), and the check below guarantees it
   contains only the characters a time-zone name can have. */
if (!/^[A-Za-z0-9_+\-/]+$/.test(REPORT_TIME_ZONE)) {
  console.error("[analytics] REPORT_TIME_ZONE is not a valid time-zone name");
}
const TZ = sql.raw(`'${REPORT_TIME_ZONE.replace(/[^A-Za-z0-9_+\-/]/g, "")}'`);

/* A visit's calendar day in the report time zone, as "YYYY-MM-DD". */
const dayOf = sql`to_char(${v.createdAt} AT TIME ZONE ${TZ}, 'YYYY-MM-DD')`;

/** WHERE clause: visits from the last `days` days (local midnight to now). */
function inPeriod(days) {
  const back = sql.raw(String(Math.max(0, days - 1)));
  return sql`${v.createdAt} >= (date_trunc('day', now() AT TIME ZONE ${TZ}) - interval '${back} days') AT TIME ZONE ${TZ}`;
}

/** Is this error "the visits table does not exist"? (PostgreSQL code 42P01) */
function isMissingTable(err) {
  const code = err?.code || err?.cause?.code;
  const text = `${err?.message ?? ""} ${err?.cause?.message ?? ""}`;
  return code === "42P01" || /relation "?visits"? does not exist/i.test(text);
}

/** One "top" list: group the period's visits by a column, biggest first. */
function topBy(db, column, days) {
  return db
    .select({
      label: column,
      views: sql`count(*)::int`,
      visitors: sql`count(distinct ${v.visitor})::int`,
    })
    .from(v)
    .where(inPeriod(days))
    .groupBy(column)
    .orderBy(sql`2 desc`)
    .limit(TOP_ROWS);
}

/** "2026-11-22" minus n days → "2026-11-…", using plain UTC date maths. */
function shiftDay(day, n) {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/**
 * @param {number} days  7, 30 or 90 (anything else falls back to 30)
 */
export async function getAnalytics(days = 30) {
  const period = PERIODS.includes(Number(days)) ? Number(days) : 30;

  try {
    const db = await getDb();

    const [
      [totals],
      [today],
      perDay,
      countries,
      cities,
      browsers,
      systems,
      devices,
      referrers,
      languages,
      timezones,
      recent,
    ] = await Promise.all([
      // Totals for the period.
      db
        .select({
          views: sql`count(*)::int`,
          visitors: sql`count(distinct ${v.visitor})::int`,
          countries: sql`count(distinct nullif(${v.country}, ''))::int`,
          // today's date in the report time zone, used to label the chart
          todayDate: sql`to_char(now() AT TIME ZONE ${TZ}, 'YYYY-MM-DD')`,
        })
        .from(v)
        .where(inPeriod(period)),

      // Today only.
      db
        .select({
          views: sql`count(*)::int`,
          visitors: sql`count(distinct ${v.visitor})::int`,
        })
        .from(v)
        .where(inPeriod(1)),

      // Per-day counts for the chart.
      db
        .select({
          day: dayOf,
          views: sql`count(*)::int`,
          visitors: sql`count(distinct ${v.visitor})::int`,
        })
        .from(v)
        .where(inPeriod(period))
        .groupBy(sql`1`),

      // The "top" lists.
      topBy(db, v.country, period),
      // Cities are grouped together with their country ("Kabul" + "AF").
      db
        .select({
          label: v.city,
          country: v.country,
          views: sql`count(*)::int`,
          visitors: sql`count(distinct ${v.visitor})::int`,
        })
        .from(v)
        .where(sql`${inPeriod(period)} and ${v.city} <> ''`)
        .groupBy(v.city, v.country)
        .orderBy(sql`3 desc`)
        .limit(TOP_ROWS),
      topBy(db, v.browser, period),
      topBy(db, v.os, period),
      topBy(db, v.device, period),
      topBy(db, v.referrer, period),
      topBy(db, v.language, period),
      topBy(db, v.timezone, period),

      // The latest individual visits.
      db.select().from(v).orderBy(desc(v.createdAt)).limit(RECENT_ROWS),
    ]);

    // Fill the days that had no visits with zeros, oldest day first.
    const byDay = Object.fromEntries(perDay.map((r) => [r.day, r]));
    const daily = [];
    for (let i = period - 1; i >= 0; i--) {
      const day = shiftDay(totals.todayDate, -i);
      daily.push({
        day,
        views: byDay[day]?.views ?? 0,
        visitors: byDay[day]?.visitors ?? 0,
      });
    }

    return {
      missingTable: false,
      period,
      timeZone: REPORT_TIME_ZONE,
      totals: {
        views: totals.views,
        visitors: totals.visitors,
        countries: totals.countries,
        todayViews: today.views,
        todayVisitors: today.visitors,
      },
      daily,
      countries,
      cities,
      browsers,
      systems,
      devices,
      referrers,
      languages,
      timezones,
      recent,
    };
  } catch (err) {
    if (isMissingTable(err)) return { missingTable: true, period };
    throw err;
  }
}
