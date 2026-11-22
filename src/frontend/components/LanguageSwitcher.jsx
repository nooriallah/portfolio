"use client";
/**
 * src/frontend/components/LanguageSwitcher.jsx — LANGUAGE DROPDOWN in the navbar.
 *
 * Shows the current language; clicking opens a small list of the languages
 * defined in src/shared/config.js (LANGUAGES). Choosing one calls setLang(),
 * which saves the choice and reloads the texts.
 *
 * Accessibility: the button announces itself as "Change language" and whether
 * the list is open; the current language is marked; Escape closes the list.
 * The spoken label is the SWITCH_LABEL text just below.
 */
import { useEffect, useState } from "react";
import { Languages, Check, ChevronDown } from "lucide-react";
import { LANGUAGES } from "@shared/config.js";
import { useLang } from "@frontend/i18n/LanguageProvider.jsx";

/* Screen-reader name of the dropdown button. */
const SWITCH_LABEL = "Change language";

export default function LanguageSwitcher() {
  const { lang, setLang } = useLang();
  const [open, setOpen] = useState(false);
  const current = LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0];

  /* Close the list with the Escape key while it is open. */
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="relative">
      {/* The dropdown button */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={`${SWITCH_LABEL} (${current.label})`}
        aria-haspopup="true"
        aria-expanded={open}
        className="inline-flex items-center gap-1.5 px-3 py-2 text-sm rounded-lg border border-line text-body hover:text-heading hover:border-accent transition"
      >
        <Languages size={16} aria-hidden="true" />
        <span>{current.label}</span>
        <ChevronDown size={14} aria-hidden="true" />
      </button>
      {open && (
        <>
          {/* Invisible full-screen layer: a click anywhere outside closes the list */}
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          {/* The list of languages */}
          <div className="absolute end-0 mt-2 w-36 z-50 rounded-lg border border-line bg-card shadow-xl overflow-hidden">
            {LANGUAGES.map((l) => (
              <button
                key={l.code}
                type="button"
                lang={l.code}
                aria-current={l.code === lang ? "true" : undefined}
                onClick={() => {
                  setLang(l.code);
                  setOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2 text-sm transition ${l.code === lang ? "text-accent bg-chip" : "text-body hover:bg-chip"}`}
              >
                <span>{l.label}</span>
                {l.code === lang && <Check size={14} aria-hidden="true" />}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
