"use client";
/**
 * src/frontend/components/Providers.jsx — CLIENT-SIDE CONTEXT FOR THE PUBLIC SITE.
 *
 * Wraps the site in:
 *  - <ThemeProvider>    dark / light (src/frontend/components/ThemeProvider.jsx)
 *  - <LanguageProvider> active language + localized content (i18n/LanguageProvider.jsx)
 *  - <SeasonProvider>   the season the site is wearing (season/SeasonProvider.jsx)
 *
 * `content` is the raw bundle from the database (server → client). The
 * initial theme/lang come from cookies read on the server, so the first
 * client render matches the server HTML exactly (no hydration warnings).
 */
import { ThemeProvider } from "./ThemeProvider.jsx";
import { LanguageProvider } from "@frontend/i18n/LanguageProvider.jsx";
import { SeasonProvider } from "@frontend/season/SeasonProvider.jsx";

/* `season` = { name, colors, effects } worked out on the server in
   src/app/page.jsx from /admin → Season theme. */
export default function Providers({ content, initialTheme, initialLang, season, children }) {
  return (
    <ThemeProvider initialTheme={initialTheme}>
      <LanguageProvider content={content} initialLang={initialLang}>
        <SeasonProvider value={season}>{children}</SeasonProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}
