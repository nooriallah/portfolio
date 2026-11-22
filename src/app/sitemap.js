/**
 * src/app/sitemap.js — sitemap.xml: tells search engines which pages exist.
 *
 * Next.js turns this file into https://your-site/sitemap.xml automatically.
 * robots.js already points search engines at that address, so this file is
 * what makes that link work.
 *
 * The portfolio is a single page, so the sitemap has one entry: the home
 * page. The admin panel is deliberately left out.
 *
 * The site address comes from NEXT_PUBLIC_SITE_URL (the same variable
 * robots.js uses). On Netlify set it under Site configuration → Environment
 * variables, e.g. https://noorullahtech.netlify.app — without it the sitemap
 * is empty, because a sitemap must contain full addresses.
 *
 * To add another public page later (for example /blog), add one more object
 * to the returned list.
 */
export default function sitemap() {
  // Site address without a trailing slash, or "" when the variable is not set.
  const base = (process.env.NEXT_PUBLIC_SITE_URL || "").trim().replace(/\/+$/, "");
  if (!base) return [];

  return [
    {
      url: `${base}/`,
      // When the page last changed: the time of the latest build / deploy.
      lastModified: new Date(),
      // A hint for crawlers on how often to come back.
      changeFrequency: "monthly",
      // The home page is the most important (and only) page.
      priority: 1,
    },
  ];
}
