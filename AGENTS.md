# Noorullah Qayoumi — Portfolio + CMS

Guide for any AI coding agent (Claude Code, Cursor, Codex, Copilot, …) working on
this repository. Read this before changing anything. `CLAUDE.md` just points here.

---

## 1. What this project is

A personal portfolio site for **Noorullah Qayoumi** (web developer, Kabul) with a
**self-built CMS** behind it, so every word, image, link and setting on the public
page is edited from `/admin` — no code change needed to update content.

It began as a React + Vite single-page portfolio and was migrated **in place** to
Next.js. There is no second copy of the project; this folder is the only one.

- Public site: one long page (`/`) with Hero, About, Work, Experience, Skills,
  Services, Reviews, Contact.
- Admin: `/admin`, email + password, manages everything and receives the messages
  sent through the contact form.
- Live: Netlify. Database: PostgreSQL on Neon. Images: Cloudinary.

---

## 2. How the owner wants you to work

These are standing instructions from the owner. They matter as much as the code.

1. **Comment everything.** Every file starts with a header comment saying what the
   file is and what it does; every section inside a file gets a short comment. He
   reads the code to make small edits himself, so uncommented code is a failure.
2. **Say where things are.** After any change, tell him in plain language which
   file and which part to open if he wants to tweak a colour, a text, spacing, etc.
   Existing files list their tweak points in the header comment — keep that habit.
3. **Never invent content.** No fake projects, clients, awards, metrics,
   testimonials, years of experience or skills. If content is missing, ask.
4. **Work in place.** Don't scaffold a parallel project folder to "start clean".
5. **Don't rewrite what works.** Prefer small, verifiable changes over refactors.
6. **Test before declaring done.** Build it, run it, look at it. See §13.

---

## 3. Stack

| Piece | Choice | Notes |
|---|---|---|
| Framework | **Next.js 16.3** App Router, **JavaScript** (no TypeScript) | Turbopack |
| UI | **React 19**, pinned `~19.2.6` | see warning below |
| Styling | **Tailwind CSS v4** via `@tailwindcss/postcss` | no `tailwind.config.js`; tokens live in `globals.css` |
| 3D | three.js + @react-three/fiber | hero + background scenes |
| Database | PostgreSQL (Neon in production) + **Drizzle ORM** | |
| Auth | bcrypt + JWT (`jose`) in an HttpOnly cookie | |
| Images | Cloudinary | |
| Icons | lucide-react | |
| Host | Netlify (`@netlify/plugin-nextjs`) | |

**Do not bump React past 19.2.x.** `@react-three/fiber@9` requires
`react@">=19 <19.3"`; `react@19.3` makes `npm install` fail with ERESOLVE. The
tilde in `package.json` is deliberate.

**Keep ESLint on v9.** `eslint-config-next` is not compatible with ESLint 10.

---

## 4. Commands

```bash
npm run dev          # local dev server on :3000
npm run build        # production build
npm run lint         # eslint

npm run db:generate  # generate a new SQL migration after editing the DB schema
npm run db:push      # APPLY migrations  (custom runner — see the warning)
npm run db:seed      # first-time data + the first admin user
npm run db:studio    # drizzle-kit studio
```

**`db:push` is not `drizzle-kit push`.** `drizzle-kit push` silently hangs against
this Neon database from Windows — it prints "Pulling schema from database…" and
exits having done nothing. `npm run db:push` therefore runs
`scripts/migrate.mjs`, a small runner that applies the generated SQL in
`drizzle/` through the same connection the app itself uses. The old behaviour is
still available as `db:push:kit` but is not expected to work here.

Workflow after changing `src/backend/db/schema.js`: `db:generate`, then `db:push`.

---

## 5. Environment variables

Local values go in `.env.local` (git-ignored). `.env.example` is a **template and
must never contain real values** — it is committed, and Netlify's secret scanner
fails the build when a real value appears in a repo file. That has already
happened once.

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | yes | Neon connection string (any Postgres URL works locally) |
| `AUTH_SECRET` | yes | signs the admin session cookie |
| `CLOUDINARY_CLOUD_NAME` / `_API_KEY` / `_API_SECRET` | uploads | image uploads; a single `CLOUDINARY_URL="cloudinary://key:secret@cloud"` is also accepted |
| `CLOUDINARY_FOLDER` | no | upload folder, defaults to `portfolio` |
| `NEXT_PUBLIC_SITE_URL` | no | used for metadata / Open Graph |
| `ANALYTICS_TRACK_LOCAL` | no | set to `1` in `.env.local` to count visits on localhost while testing the analytics; **leave unset on Netlify** |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | seeding only | used by `db:seed`; **do not set these on Netlify** |

---

## 6. The CMS engine — the one thing to understand

The admin panel is **not** hand-written per field. One schema file drives the
database reads, the admin forms, the parsing and the public output. Adding a field
is usually a one-line change plus a migration.

```
src/backend/cms/schema.js    ← THE SOURCE OF TRUTH
   SETTINGS_GROUPS   site, hero, about, contact, form, sections, nav, ui
   COLLECTIONS       projects, skills, services, experience, reviews, socials
src/shared/config.js         LANGUAGES (en, fa, ps) + NAV_IDS, shared with the site
```

Every field is `{ name, type, label, … }`. Supported types: `text`, `textarea`,
`url`, `image`, `file`, `number`, `boolean`, `select`, `tags`, `pairs`, and the
translated ones `i18n`, `i18n-textarea`, `i18n-list`.

`image` and `file` both store just a URL and both offer Upload / Replace /
Remove through `/api/upload` → Cloudinary. The difference: `file` (used for the
CV) is uploaded as a Cloudinary **raw** asset, delivered byte-for-byte with its
extension kept, because Cloudinary blocks PDF delivery through its image
pipeline by default. Size limits and accepted types live in ONE place,
`src/backend/media/limits.js`, imported by both the route and the admin field so
the browser refuses a bad file before sending it. Documents are capped at 9 MB,
not 10, because Next.js drops request bodies over 10 MB with an empty 500
before our code runs and multipart adds overhead.

The flow, both directions:

```
schema.js ─▶ Fields.jsx / Forms.jsx      render the admin inputs
          ─▶ parse.js                    form data ─▶ values to store
          ─▶ localize.js                 stored value ─▶ one language for the UI
```

**To add an editable field:** add it to the right group/collection in
`schema.js`; add the column in `src/backend/db/schema.js`; run `db:generate` +
`db:push`; use it in the public component. The admin form updates itself.

### Translations
Translatable columns are JSONB holding `{ en, fa, ps }`. Nothing is translated
automatically — the owner types each language in the admin. `LanguageProvider`
flattens the bundle into a plain `t` object for the active language, so public
components read `t.something`, never the raw JSON. Farsi and Pashto are RTL;
`layout.jsx` sets `dir` and `globals.css` styles `[dir="rtl"]`.

### Caching / when the site updates
`getContent()` in `src/backend/cms/content.js` is wrapped in `unstable_cache` with the
tag `"content"`. Every admin write calls `bustContent()` (`updateTag("content")` +
`revalidatePath("/")`) in `src/backend/cms/actions.js`, so a save is visible on the
public page immediately. **If you add a new write path, call `bustContent()`** or
edits will appear to do nothing.

Note this cache is persisted on disk in `.next/cache` — during debugging a page
can render fine from cache even with the database unreachable. Delete `.next` for
an honest test.

---

## 7. Folder layout — frontend / backend / shared

The code is split into three top-level folders under `src/`. This is a folder
separation inside ONE Next.js app, not two deployables: one `npm run dev`, one
build, one Netlify site.

```
src/
  app/        ROUTES ONLY — Next.js requires them here. Keep these files thin:
              load data, pass it to a component. No business logic.
  frontend/   everything the visitor sees        → import as @frontend/…
  backend/    data, server logic, admin panel    → import as @backend/…
  shared/     the few things both sides need     → import as @shared/…
  proxy.js    middleware (must stay at this exact path)
```

Each folder has its own README with the detail: `src/frontend/README.md`,
`src/backend/README.md`, `src/shared/README.md`. Read the one you are working in.

```
src/app/
  layout.jsx              <html>: reads theme + lang cookies, sets class/dir
  page.jsx                public home page (server component) → Providers → Site
  error.jsx               friendly error screen; detects DB errors and hints
  robots.js               robots.txt (keeps crawlers out of /admin, links the sitemap)
  sitemap.js              sitemap.xml — one entry, the home page
  api/upload/route.js     POST = Cloudinary upload · GET = credentials self-check
  api/track/route.js      POST = record one public page view (analytics, §8)
  admin/(auth)/login/     login page
  admin/(panel)/          admin shell + dashboard + all editing screens
      layout.jsx          navy sidebar + white frame + the scroll model (§9)
      page.jsx            dashboard: live KPI cards + SVG charts
      [collection]/       list  +  [id]/ edit form  (generated from schema.js)
      settings/[group]/   one settings group
      analytics/          visitor analytics (§8)
      messages/           contact-form inbox
      account/            change password

src/frontend/
  components/             Site.jsx + Hero/About/Work/Experience/Skills/
                          Services/Reviews/Contact/Navbar/Footer, theme and
                          language switches, Providers
  components/three/       3D scenes (hero, backdrop, desk character)
  components/ui/          Reveal, Tilt, Section, SplitText, Stagger, Pagination
                          (Reveal / SplitText / Stagger: how content is hidden
                          before it scrolls into view is CSS — globals.css,
                          "Scroll reveals" — see §12)
  hooks/                  scroll, pointer, parallax, device tier, reduced motion
  i18n/LanguageProvider   localizes the content bundle for the active language
  season/                 the season theme: SeasonProvider (context), SeasonLayer
                          (glow + falling pieces), SeasonToggle (visitor's pause
                          button), seasons.js (effect + 3D colour tables) — §9b
  styles/globals.css      ALL design tokens, light/dark, RTL, the .admin palette,
                          the "SEASON THEMES" block and the "ADMIN SHELL SCROLL
                          LOCK" block
  utils/, assets/

src/backend/
  cms/schema.js           ← the CMS definition (§6)
  cms/content.js          getContent(): the whole public bundle, cached
  cms/actions.js          every admin server action
  cms/parse.js            form → values
  cms/public-actions.js   sendMessage(): the public contact form
  db/index.js             getDb(): Neon HTTP driver for *.neon.tech, node-pg
                          otherwise. The missing-URL check is INSIDE create()
                          on purpose — see §12.
  db/schema.js            Drizzle tables
  auth/index.js           sessions, bcrypt, requireAdmin (Node runtime)
  auth/session-token.js   JWT verify only — Edge-safe, used by proxy.js
  analytics/              visitor analytics: track.js (record a visit),
                          report.js (numbers for the admin page), geo.js
                          (country/city from platform headers), user-agent.js
                          (browser / OS / device)
  security/rate-limit.js  in-memory attempt limits for the admin login and the
                          contact form (the numbers live next to each action:
                          LOGIN_LIMITS in cms/actions.js, CONTACT_LIMITS in
                          cms/public-actions.js)
  media/cloudinary.js     uploadImage / uploadFile + credential parsing + errors
  media/limits.js         upload size limits + accepted document types (shared
                          with the admin field so it can refuse files early)
  admin-ui/               Fields, Forms, AdminNav, Charts, SortableList, SeasonPicker,
                          LoginForm, PasswordForm, PageHeader,
                          SeoPreview (the live Google / share-card preview)
  seed-data/              legacy projects.js + translations.js, used ONLY by
                          `npm run db:seed` to populate a fresh database.
                          They look unused — they are not. Do not delete them
                          without also rewriting scripts/seed.mjs.

src/shared/
  config.js               LANGUAGES, DEFAULT_LANG, LANG_CODES, NAV_IDS
  localize.js             isI18n / pick / localize — { en, fa, ps } → string
  icons/                  BrandIcons.jsx + name→component maps
```

### The import rules that keep the split honest

- `@frontend/…` never imports `@backend/…`. The single deliberate exception is
  `Contact.jsx` importing the `sendMessage` server action — that is this app's
  version of calling an API endpoint. Wanting a second exception is a sign the
  thing belongs in `@shared/`.
- `@backend/…` never imports `@frontend/…`. Not once.
- `@shared/…` imports neither. It stays small on purpose.
- Route files in `src/app/` may import from all three — that is their job.

Run this to check the rules still hold before you commit:

```bash
grep -rn "@backend/" src/frontend/   # expect only Contact.jsx
grep -rn "@frontend/" src/backend/   # expect nothing
grep -rn "@frontend/\|@backend/" src/shared/   # expect nothing
```

---

## 8. Database

Tables: `settings` (key + JSONB value, one row per settings group), `projects`,
`skill_groups`, `services`, `experience` (`kind` = work | education), `reviews`,
`socials`, `messages` (contact form), `admin_users`, `visits` (visitor analytics —
one row per public page view; no IP address is stored, see "Visitor analytics"
below).

Every content table has an integer `sort` column; lists are ordered
`ORDER BY sort ASC, id ASC` in both the admin and the public site. Migrations live
in `drizzle/` and are generated, never hand-written.

### Visitor analytics (`/admin/analytics`)

Self-hosted, no third-party script, no cookie. The flow:

```
frontend/components/VisitBeacon.jsx   one POST per page load (path, referrer,
        │                             browser language, time zone)
        ▼
app/api/track/route.js                public, always answers 204
        ▼
backend/analytics/track.js            decides whether the visit counts, adds
        │                             country/city (geo.js, from the hosting
        │                             platform's headers) and browser/OS/device
        │                             (user-agent.js), inserts into `visits`
        ▼
backend/analytics/report.js           getAnalytics(days) → totals, per-day
        │                             series, top lists, latest visits
        ▼
app/admin/(panel)/analytics/page.jsx  the screen (DailyChart is in
                                      admin-ui/Charts.jsx)
```

- **Not counted:** bots, the logged-in admin, cross-site requests, localhost /
  private-network hosts (unless `ANALYTICS_TRACK_LOCAL=1`), and anything over
  `TRACK_LIMITS` per IP. All in `track.js`.
- **Location only exists on the hosting platform.** `geo.js` reads Netlify's
  `x-nf-geo` / `x-country` headers. In Docker or `npm run dev` there are no such
  headers, so country and city are empty and the page shows the browser's time
  zone instead.
- **"Visitors" are per day.** The `visitor` column is a hash of date + IP +
  user agent + `AUTH_SECRET`; it cannot link one day to the next. Never store
  the raw IP.
- **`/api/track` must stay out of the `src/proxy.js` matcher** — visitors are
  not logged in.
- Days are cut at midnight in `REPORT_TIME_ZONE` (top of `report.js`).
- Rows older than `TRACK_LIMITS.keepDays` are pruned by `track.js` itself.
- The page shows a "run `npm run db:push`" card if the `visits` table is missing,
  and `track.js` swallows that error, so a deploy before the migration is safe.

---

## 9. Admin panel specifics

**Scroll model.** From 768px up the admin is a fixed one-screen app: the page
itself never scrolls, and the sidebar and content are separate scroll areas. This
is done in two places that must stay in sync — the `md:h-screen md:overflow-hidden`
classes in `admin/(panel)/layout.jsx`, and the `ADMIN SHELL SCROLL LOCK` block at
the bottom of `globals.css` which pins `html`/`body` via `:has(.admin)`. Below
768px it stacks and scrolls normally. Only the `lg:` breakpoint was locked
originally and that was not enough — a Windows laptop at 150% display scaling
reports under 1024px and kept scrolling.

**Reordering.** `src/backend/admin-ui/SortableList.jsx` gives every collection list
a drag handle, built on pointer events (mouse + touch, no drag library). It
auto-scrolls when you hold a row near the top or bottom edge, so long lists work.
It commits through the `reorderItems` action, which writes the whole new order in
one `UPDATE … FROM (VALUES …)` statement rather than one query per row — that
matters over a remote Neon connection. The ↑ ↓ buttons remain for keyboard use.

Two traps found the hard way and already handled here: the drag must be tracked on
`window`, because React moves the row you are holding and the browser then drops
the pointer capture, so a `pointerup` on the list itself is lost; and the on-screen
order must be mirrored in a ref, because those window listeners cannot read state.

**New items on top.** A collection marked `newestFirst: true` in `cms/schema.js`
(currently only `projects`) inserts new rows above the rest instead of appending.

**Colours.** The admin has its own palette scoped to `.admin` in `globals.css`
(`--adm-navy`, `--adm-amber`, `--adm-page`). Amber buttons use `.btn-accent`.

---

## 9b. Season theme (spring / summer / autumn / winter)

The public site can wear a season, chosen in **/admin → Season theme** (settings
group `season`: `mode` = auto | spring | summer | autumn | winter | off, plus two
booleans `colors` and `effects`, both ON until unticked). Nothing is seeded: an
empty group behaves as `auto` with both switches on.

```
shared/season.js              the mode list + "which season is it today"
        │                     (astronomical / Afghan-calendar dates, UTC)
        ▼
app/page.jsx                  resolves the season ON THE SERVER and passes
        │                     { name, colors, effects } to <Providers>
        ▼
frontend/season/SeasonProvider.jsx   useSeason() for every component
        ├─ components/Site.jsx        sets data-season / data-season-colors
        │                             on the page's outer <div>
        ├─ season/SeasonLayer.jsx     fixed layer: glow + falling/rising pieces
        ├─ season/SeasonToggle.jsx    visitor's pause button (localStorage)
        └─ three/HeroCanvas, SiteBackdrop → scenes take a `season` prop and
                                      merge colours from season/seasons.js
```

- **Colours are a remap, not new classes.** Every component keeps its
  `from-blue-500 to-indigo-600` / `text-accent` classes; the "SEASON THEMES"
  block in `globals.css` overrides `--accent` and four Tailwind colour variables
  (`--color-blue-500/600`, `--color-indigo-500/600`) inside `[data-season]`.
  So a new blue-ish class added to a component is themed automatically — but
  only if it uses one of those four colours.
- **The admin is never themed** — the attributes sit on the public `Site` root.
- **The moving effect is pure CSS** (three nested animations per piece). Piece
  positions come from a fixed-seed PRNG so server and client render the same
  markup. It sits at `z-index: 1`: above the 3D backdrop, behind the content.
- It is removed under `prefers-reduced-motion`, halved on phones, and the
  visitor can pause it. Keep it that way — it is decoration.
- Adding a season = one entry in `shared/season.js` (`SEASONS`, `SEASON_INFO`,
  `SEASON_STARTS`), one in each table of `season/seasons.js`, a colour rule and
  a glow rule in `globals.css`, and an icon in `SeasonPicker.jsx` /
  `SeasonToggle.jsx`.
- The admin picker is a new field type, `season` (`admin-ui/SeasonPicker.jsx`,
  handled in `Fields.jsx` and `cms/parse.js`).

---

## 10. Deployment (Netlify)

The repo is connected to Netlify from GitHub; pushing to the main branch deploys.

1. **Environment variables must be set in Netlify** (Site configuration →
   Environment variables). `.env.local` is git-ignored, so Netlify never sees it.
   `DATABASE_URL` and `AUTH_SECRET` are the required two.
2. **Secret scanning.** Netlify searches the repo and build output for the values
   of those variables and fails the build on a match. `netlify.toml` therefore
   lists `NEXT_PUBLIC_SITE_URL`, `CLOUDINARY_CLOUD_NAME` and `CLOUDINARY_FOLDER`
   under `SECRETS_SCAN_OMIT_KEYS` — they are public by nature (`NEXT_PUBLIC_*` is
   compiled into the browser bundle; the cloud name and folder appear in every
   image URL). The genuine secrets are deliberately still scanned. Don't add them
   to that list; fix the leak instead.
3. Migrations are run by hand from a developer machine against the Neon URL
   (`db:push`, then `db:seed` the first time). The build does not touch the
   database — `/` is server-rendered on demand, not prerendered.


### Docker (optional — runs alongside the Netlify deploy, does not replace it)

`Dockerfile`, `docker-compose.yml` and `.dockerignore` in the project root build
a small production image: `docker compose up --build -d` → http://localhost:3000.

- The Dockerfile sets `NEXT_OUTPUT=standalone`; `next.config.mjs` turns on
  Next's standalone output **only** when that variable is set, so Netlify and
  `npm run dev` are unaffected. Don't make `output` unconditional.
- Secrets are not in the image: compose reads `.env.local` at container start.
- `NEXT_PUBLIC_SITE_URL` is compiled in at build time, so it is passed as a
  build argument (see `docker-compose.yml`).
- `node_modules` is installed inside the image for Linux. Never copy a
  `node_modules` folder between Windows and Linux — reinstall with `npm ci`.

---

## 11. SEO and link previews

All the `<meta>` tags are built in `generateMetadata()` in `src/app/page.jsx`
from the **SEO & sharing** settings group (`/admin/settings/seo`). Nothing is
hard-coded: title, description, keywords, canonical, author, Open Graph (the
card WhatsApp / LinkedIn / Facebook / Telegram show), the Twitter card, the
favicon and apple-touch-icon, `robots`, and the Google verification tag.

Three things worth knowing before changing any of it:

- **Every field is optional and falls back.** Empty SEO title → Site title →
  a hard-coded last resort; empty share image → hero portrait → about photo →
  logo. The page can never end up with no title or a blank share card.
- **The text is per-language.** `generateMetadata` reads the `lang` cookie and
  picks that language, so a visitor reading the Farsi page shares a Farsi
  preview. `og:locale` follows, and the other two languages are listed as
  `og:locale:alternate`. There are **no hreflang alternates**, deliberately:
  all three languages live at the same URL (the language is a cookie, not a
  path), so pointing hreflang at per-language URLs would be a lie.
- **`og:image:width/height` are only declared for the dedicated share image**,
  whose size the admin field specifies as 1200×630. For a fallback portrait we
  stay silent rather than claim a size the file does not have — wrong
  dimensions make platforms lay the card out badly.

The admin page shows a live Google + social-card preview above the form
(`src/backend/admin-ui/SeoPreview.jsx`). It is driven by a `preview: "seo"`
key on the group in `cms/schema.js`, and it reads the form through a ref with
`FormData` on every `input` event rather than tracking each field — so adding
or renaming SEO fields needs no change to the preview component.

---

## 12. Traps to know about (all previously hit)

- **Nothing may throw at module scope.** A top-level `throw` for a missing env var
  broke `next build` during "Collecting page data" with the misleading message
  `Failed to collect configuration for /`. Validate inside the function instead.
- **No inline `<script>` anywhere.** React 19 / Next 16 refuse to execute script
  tags rendered by components, and `next/script` with `beforeInteractive` produced
  the same warning. The "follow the OS dark mode until the user chooses" behaviour
  is therefore pure CSS: a `theme-system` class on `<html>` plus a
  `@custom-variant dark` rule in `globals.css`. Don't reintroduce a theme script.
- **React resets form fields after a server action resolves.** Where the old values
  must stay on screen, submit manually with
  `startTransition(() => formAction(new FormData(e.currentTarget)))` instead of
  `<form action={…}>` — `SettingsForm` does this.
- **Custom CSS on broad selectors goes inside `@layer base`.** CSS written
  outside a layer outranks every Tailwind utility. The theme-fade rule
  (`body * { transition: … }`) used to be unlayered and silently disabled every
  `transition-*` / `duration-*` class on the site. Component-specific classes
  (`.reveal`, `.stagger-item` …) are fine unlayered — they are meant to win.
- **Content must never depend on JavaScript to become visible.** The scroll
  reveals hide content with CSS that un-hides itself after 4 s if JavaScript has
  not started (`motion-failsafe` in `globals.css`); `Site.jsx` sets
  `<html data-motion="on">` once it runs, and `layout.jsx` has a `<noscript>`
  style for JS-off browsers. First-screen content uses the `immediate` prop on
  `Reveal` / `SplitText` (pure CSS animation). Don't go back to inline
  `opacity: 0` in the server-rendered HTML.
- **Hover-only UI needs a touch fallback.** Tailwind v4 applies `hover:` /
  `group-hover:` only on devices that can hover, so anything revealed on hover
  is invisible on phones. Use the `touch:` variant (defined in `globals.css`) —
  the project cards in `Work.jsx` show a caption strip this way.
- **`.env.example` must stay empty of real values** (§5).
- Tailwind v4 has no config file here; add design tokens in `globals.css`.
- `src/proxy.js` is this version's middleware file, and runs on the Edge runtime —
  only import Edge-safe code there (that is why `session-token.js` is split out
  from `auth.js`).

---

## 13. Checklist before saying a task is done

Build (`npm run build`) and lint clean; the page actually opened and looked at,
desktop **and** ~390px mobile; no console errors; dark and light mode; RTL not
broken if you touched layout; admin still loads and saves; and if you changed
ordering, caching or a write path, confirm the public page reflects it after a
reload. Screenshots taken *after* the final change, not before it.

---

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
