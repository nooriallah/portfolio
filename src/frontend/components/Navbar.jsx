"use client";
/**
 * src/frontend/components/Navbar.jsx — FIXED HEADER: logo, section links, theme +
 * language switch, "Hire me" button, mobile menu, reading-progress hairline.
 * Nav labels come from /admin → Navigation (t.nav); section order is NAV_IDS
 * in src/backend/cms/schema.js.
 *
 * The logo and the section links are real links (<a href="#about">), not
 * buttons: search engines can follow them, a visitor can right-click →
 * "Copy link address" to share a section, and they still work if JavaScript
 * fails. Clicking one scrolls smoothly (see `go` below).
 *
 * The labels read out by screen readers for the icon-only menu button are
 * the MENU_LABEL texts just below.
 */
import { useState } from "react";
import { Menu, X, ArrowRight } from "lucide-react";
import { NAV_IDS } from "@shared/config.js";
import { scrollToId } from "../utils/scroll.js";
import { useLang } from "@frontend/i18n/LanguageProvider.jsx";
import LanguageSwitcher from "./LanguageSwitcher.jsx";
import ThemeToggle from "./ThemeToggle.jsx";
import ScrollProgressBar from "./ui/ScrollProgressBar.jsx";

/* Sections left OUT of the desktop link row. "contact" is hidden there
   because the "Hire me" button beside the links already goes to the contact
   section. The phone menu still lists it, because that button is not shown
   on small screens. To bring the Contact link back on desktop, empty this
   list: `const DESKTOP_HIDDEN = [];` */
const DESKTOP_HIDDEN = ["contact"];

/* Screen-reader names for the mobile menu button (it shows only an icon). */
const MENU_LABEL = { open: "Open menu", close: "Close menu" };

export default function Navbar({ scrolled, active }) {
  const { t } = useLang();
  const [open, setOpen] = useState(false);

  /* Scroll to a section and close the mobile menu.
     When called from a link click, `event` is passed so the browser's own
     instant jump is cancelled in favour of the smooth scroll. Modified clicks
     (Ctrl / Cmd / Shift / middle button = "open in new tab") are left alone. */
  const go = (id, event) => {
    if (event) {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.button > 0) return;
      event.preventDefault();
    }
    setOpen(false);
    scrollToId(id);
  };

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${scrolled ? "bg-bg/80 backdrop-blur border-b border-line-soft py-3" : "py-5"}`}
    >
      <div className="max-w-6xl mx-auto px-6 flex items-center justify-between">
        {/* Logo → top of the page */}
        <a
          href="#home"
          onClick={(e) => go("home", e)}
          className="flex items-center gap-2 text-heading font-bold text-lg"
        >
          <span className="grid place-items-center w-9 h-9 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 text-white">
            N
          </span>
          {/* Show only the name here not surname */}
          {(t.hero.name || "").split(" ")[0]}
        </a>

        {/* Desktop section links (without the ones in DESKTOP_HIDDEN above).
            aria-current marks the section in view. */}
        <nav aria-label="Sections" className="hidden lg:flex items-center gap-1">
          {NAV_IDS.filter((id) => !DESKTOP_HIDDEN.includes(id)).map((id) => (
            <a
              key={id}
              href={`#${id}`}
              onClick={(e) => go(id, e)}
              aria-current={active === id ? "location" : undefined}
              className={`px-3 py-2 text-sm rounded-md transition-colors ${active === id ? "text-accent" : "text-muted hover:text-heading"}`}
            >
              {t.nav[id]}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <LanguageSwitcher />
          <a
            href="#contact"
            onClick={(e) => go("contact", e)}
            className="hidden lg:inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white rounded-lg bg-gradient-to-r from-blue-500 to-indigo-600 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent transition"
          >
            {t.ui.hireMe} <ArrowRight size={16} />
          </a>
          {/* Mobile menu button (icon only, so it needs a spoken label).
              aria-expanded tells assistive tech whether the menu is open. */}
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-label={open ? MENU_LABEL.close : MENU_LABEL.open}
            aria-expanded={open}
            aria-controls="mobile-menu"
            className="lg:hidden text-heading p-2"
          >
            {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Mobile menu (below the lg breakpoint) — lists every section,
          including Contact, since "Hire me" is hidden at this size */}
      {open && (
        <nav
          id="mobile-menu"
          aria-label="Sections"
          className="lg:hidden bg-bg/95 backdrop-blur border-t border-line-soft px-6 py-4 flex flex-col gap-1"
        >
          {NAV_IDS.map((id) => (
            <a
              key={id}
              href={`#${id}`}
              onClick={(e) => go(id, e)}
              aria-current={active === id ? "location" : undefined}
              className="text-start px-2 py-2 text-body hover:text-accent"
            >
              {t.nav[id]}
            </a>
          ))}
        </nav>
      )}

      <ScrollProgressBar />
    </header>
  );
}
