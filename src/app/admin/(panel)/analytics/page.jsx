/**
 * src/app/admin/(panel)/analytics/page.jsx — VISITOR ANALYTICS (/admin/analytics).
 *
 * Who visited the public site: how many people, from where, with which
 * browser and device, and where they came from. Top to bottom:
 *
 *   Header  — title + the "7 / 30 / 90 days" switch (changes ?days= in the URL)
 *   Row 1   — four number cards: Visitors · Page views · Today · Countries
 *   Row 2   — chart: visitors and page views per day
 *   Row 3+  — "top" lists: Countries, Cities, Browsers, Operating systems,
 *             Devices, Traffic sources, Languages, Time zones
 *   Last    — table of the latest individual visits
 *
 * WHERE THE DATA COMES FROM
 *   collected by  src/frontend/components/VisitBeacon.jsx → POST /api/track
 *   saved by      src/backend/analytics/track.js   (what counts / what doesn't)
 *   summed up by  src/backend/analytics/report.js  (time zone, rows per list)
 *   stored in     the `visits` table (src/backend/db/schema.js)
 *
 * All numbers are live from the database — nothing is invented.
 *
 * Tweak points in THIS file:
 *   card look ........ the `card` constant
 *   list titles ...... the `lists` array (order = order on the page)
 *   "Unknown" texts .. the `EMPTY` labels
 * The chart itself is <DailyChart> in src/backend/admin-ui/Charts.jsx.
 */
import Link from "next/link";
import { Users, Eye, CalendarDays, Globe } from "lucide-react";
import { getAnalytics, PERIODS } from "@backend/analytics/report.js";
import { DailyChart } from "@backend/admin-ui/Charts.jsx";
import { PageHeader } from "@backend/admin-ui/PageHeader.jsx";

/* Shared card look (same as the dashboard). */
const card = "rounded-2xl bg-surface border border-line p-5";

/* What to show when a value was not available for a visit. */
const EMPTY = {
  place: "Unknown",
  referrer: "Direct / typed address",
  other: "Unknown",
};

/* Code → readable name, e.g. "AF" → "Afghanistan", "fa-AF" → "Persian (Afghanistan)". */
const regionNames = new Intl.DisplayNames(["en"], { type: "region" });
const languageNames = new Intl.DisplayNames(["en"], { type: "language" });
function countryName(code) {
  if (!code) return EMPTY.place;
  try {
    return regionNames.of(code) || code;
  } catch {
    return code;
  }
}
function languageName(tag) {
  if (!tag) return EMPTY.other;
  try {
    return languageNames.of(tag) || tag;
  } catch {
    return tag;
  }
}

/**
 * ONE "TOP" LIST CARD — a title and up to eight rows.
 * Each row: label on the left, number of page views on the right, and a pale
 * amber bar behind the row whose length is that row's share of the total.
 *   rows  : [{ label, sub?, views, visitors }]
 *   total : all page views in the period (for the bar length / percentage)
 */
function TopList({ title, hint, rows, total }) {
  return (
    // min-w-0: lets the card shrink to its grid column on a phone instead of
    // being pushed wider by a long label.
    <div className={`${card} min-w-0`}>
      <h2 className="font-semibold text-heading">{title}</h2>
      <p className="text-xs text-faint mb-3">{hint}</p>
      {rows.length === 0 ? (
        <p className="text-sm text-faint">No data yet.</p>
      ) : (
        <ul className="space-y-1.5">
          {rows.map((r) => {
            const share = total > 0 ? Math.round((r.views / total) * 100) : 0;
            return (
              <li
                key={`${r.label}|${r.sub ?? ""}`}
                className="relative overflow-hidden rounded-lg"
                title={`${r.views} page view${r.views === 1 ? "" : "s"} · ${r.visitors} visitor${r.visitors === 1 ? "" : "s"} · ${share}%`}
              >
                {/* the share bar (behind the text) */}
                <span
                  aria-hidden="true"
                  className="absolute inset-y-0 start-0 rounded-lg bg-[var(--adm-amber)]/15"
                  style={{ width: `${Math.max(share, 2)}%` }}
                />
                <span className="relative flex items-center gap-2 px-2.5 py-1.5 text-sm">
                  <span className="truncate text-heading">{r.label}</span>
                  {r.sub && <span className="shrink-0 text-xs text-faint">{r.sub}</span>}
                  <span className="ms-auto shrink-0 tabular-nums font-semibold text-heading">{r.views}</span>
                  <span className="w-9 shrink-0 text-end text-xs tabular-nums text-faint">{share}%</span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default async function AnalyticsPage({ searchParams }) {
  // ?days=7 | 30 | 90 — anything else means 30.
  const { days } = await searchParams;
  const data = await getAnalytics(Number(days) || 30);

  /* ---- The period switch shown at the top right ---- */
  const periodSwitch = (
    <div className="inline-flex rounded-xl border border-line bg-surface p-1 text-xs font-semibold">
      {PERIODS.map((p) => (
        <Link
          key={p}
          href={`/admin/analytics?days=${p}`}
          aria-current={data.period === p ? "page" : undefined}
          className={`px-3 py-1.5 rounded-lg transition ${
            data.period === p ? "btn-accent" : "text-muted hover:text-heading"
          }`}
        >
          {p} days
        </Link>
      ))}
    </div>
  );

  const header = (
    <PageHeader
      title="Analytics"
      description="Who visited your site: how many people, from where, and with what."
      action={data.missingTable ? null : periodSwitch}
    />
  );

  /* ---- First run: the database table has not been created yet ---- */
  if (data.missingTable) {
    return (
      <>
        {header}
        <div className={`${card} max-w-2xl`}>
          <h2 className="font-semibold text-heading">One step left: create the analytics table</h2>
          <p className="mt-2 text-sm text-body">
            Visits are saved in a new database table called <code className="px-1 rounded bg-chip">visits</code>,
            which does not exist yet. In the project folder run:
          </p>
          <pre className="mt-3 p-3 rounded-lg bg-chip text-sm text-heading overflow-x-auto">npm run db:push</pre>
          <p className="mt-3 text-sm text-muted">
            It only adds the new table; nothing existing is changed. Then reload this page.
          </p>
        </div>
      </>
    );
  }

  const { totals } = data;

  /* ---- Row 1: the four number cards (first one dark, like the dashboard) ---- */
  const kpis = [
    { label: "Visitors", value: totals.visitors, hint: `last ${data.period} days`, icon: Users, dark: true },
    { label: "Page views", value: totals.views, hint: `last ${data.period} days`, icon: Eye },
    { label: "Today", value: totals.todayVisitors, hint: `${totals.todayViews} page view${totals.todayViews === 1 ? "" : "s"} today`, icon: CalendarDays },
    { label: "Countries", value: totals.countries, hint: "with at least one visit", icon: Globe },
  ];

  /* ---- Rows 3+: the "top" lists, in the order they appear ---- */
  const lists = [
    {
      title: "Countries",
      hint: "Where visitors are",
      rows: data.countries.map((r) => ({ ...r, label: countryName(r.label), sub: r.label || null })),
    },
    {
      title: "Cities",
      hint: "Approximate, from the network address",
      rows: data.cities.map((r) => ({ ...r, sub: r.country || null })),
    },
    { title: "Browsers", hint: "Chrome, Safari, Firefox …", rows: data.browsers },
    { title: "Operating systems", hint: "Windows, Android, iOS …", rows: data.systems },
    { title: "Devices", hint: "Desktop, mobile or tablet", rows: data.devices },
    {
      title: "Traffic sources",
      hint: "The site visitors came from",
      rows: data.referrers.map((r) => ({ ...r, label: r.label || EMPTY.referrer })),
    },
    {
      title: "Languages",
      hint: "The visitor's browser language",
      rows: data.languages.map((r) => ({ ...r, label: languageName(r.label), sub: r.label || null })),
    },
    {
      title: "Time zones",
      hint: "A second hint at location",
      rows: data.timezones.map((r) => ({ ...r, label: r.label || EMPTY.other })),
    },
  ];

  /* Date + time of a visit, shown in the report time zone. */
  const when = (date) =>
    date.toLocaleString("en-GB", {
      timeZone: data.timeZone,
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });

  return (
    <>
      {header}

      {/* ---- Row 1: number cards ---- */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map(({ label, value, hint, icon: Icon, dark }) => (
          <div
            key={label}
            className={`relative rounded-2xl p-5 border ${
              dark
                ? "bg-[var(--adm-navy)] border-transparent text-white shadow-[0_18px_40px_-24px_rgba(31,43,91,0.8)]"
                : "bg-surface border-line text-heading"
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <p className={`text-xs font-semibold uppercase tracking-wider ${dark ? "text-white/70" : "text-muted"}`}>
                {label}
              </p>
              <span
                className={`grid place-items-center w-8 h-8 rounded-lg ${
                  dark ? "bg-white/10 text-white" : "bg-[var(--adm-amber)]/15 text-[var(--adm-amber)]"
                }`}
              >
                <Icon size={15} />
              </span>
            </div>
            <p className="mt-3 text-3xl font-bold tabular-nums tracking-tight">{value}</p>
            <p className={`mt-1 text-xs ${dark ? "text-white/60" : "text-faint"}`}>{hint}</p>
          </div>
        ))}
      </div>

      {/* ---- Row 2: visits per day ---- */}
      <div className={`${card} mt-6`}>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
          <div>
            <h2 className="font-semibold text-heading">Visits per day</h2>
            <p className="text-xs text-faint">
              Last {data.period} days · days start at midnight, {data.timeZone} time
            </p>
          </div>
          {/* legend: what the two bars mean */}
          <div className="flex items-center gap-4 text-xs text-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[var(--adm-amber)]" /> Visitors
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-muted/40" /> Page views
            </span>
          </div>
        </div>
        {totals.views === 0 ? (
          <p className="py-10 text-center text-sm text-faint">
            No visits recorded in this period yet.
          </p>
        ) : (
          <DailyChart data={data.daily} />
        )}
      </div>

      {/* ---- Rows 3+: top lists ---- */}
      <div className="mt-6 grid gap-4 md:grid-cols-2 2xl:grid-cols-4">
        {lists.map((l) => (
          <TopList key={l.title} title={l.title} hint={l.hint} rows={l.rows} total={totals.views} />
        ))}
      </div>

      {/* ---- Latest visits ---- */}
      <div className={`${card} mt-6`}>
        <h2 className="font-semibold text-heading">Latest visits</h2>
        <p className="text-xs text-faint mb-3">The most recent page views, newest first</p>
        {data.recent.length === 0 ? (
          <p className="text-sm text-faint">No visits yet.</p>
        ) : (
          // The table scrolls sideways on a narrow screen instead of squashing.
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="text-start text-xs font-semibold uppercase tracking-wider text-muted">
                  <th className="py-2 pe-4 text-start font-semibold">When</th>
                  <th className="py-2 pe-4 text-start font-semibold">Location</th>
                  <th className="py-2 pe-4 text-start font-semibold">Browser</th>
                  <th className="py-2 pe-4 text-start font-semibold">Device</th>
                  <th className="py-2 pe-4 text-start font-semibold">Came from</th>
                  <th className="py-2 text-start font-semibold">Language</th>
                </tr>
              </thead>
              <tbody>
                {data.recent.map((r) => (
                  <tr key={r.id} className="border-t border-line-soft text-body">
                    <td className="py-2 pe-4 whitespace-nowrap tabular-nums">
                      <time dateTime={r.createdAt.toISOString()}>{when(r.createdAt)}</time>
                    </td>
                    <td className="py-2 pe-4">
                      {r.country || r.city
                        ? [r.city, countryName(r.country)].filter(Boolean).join(", ")
                        : r.timezone || EMPTY.place}
                    </td>
                    <td className="py-2 pe-4 whitespace-nowrap">
                      {r.browser} <span className="text-faint">· {r.os}</span>
                    </td>
                    <td className="py-2 pe-4">{r.device}</td>
                    <td className="py-2 pe-4">{r.referrer || <span className="text-faint">Direct</span>}</td>
                    <td className="py-2">{r.language || <span className="text-faint">—</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ---- What is and is not counted ---- */}
      <p className="mt-6 text-xs text-faint max-w-3xl">
        Not counted: you while logged in to this panel, robots and crawlers, and visits on
        localhost. No cookies are used and no IP addresses are stored. A &ldquo;visitor&rdquo; is one
        person on one day; someone who returns on another day is counted again. Visits older
        than a year are deleted automatically.
      </p>
    </>
  );
}
