"use client";
/**
 * src/frontend/components/Site.jsx — THE PUBLIC PAGE SHELL (was src/App.jsx).
 *
 * Stacks the eight sections in order, with the fixed 3D backdrop behind
 * them, and dresses the page in the current season (src/frontend/season/). To reorder or remove a section, edit the list inside <div className="relative z-10">.
 * Section ids (used by the navbar) are set inside each component.
 */
import { useEffect } from "react";
import useScrollSpy from "@frontend/hooks/useScrollSpy.js";
import Navbar from "./Navbar.jsx";
import Hero from "./Hero.jsx";
import About from "./About.jsx";
import Work from "./Work.jsx";
import Experience from "./Experience.jsx";
import Skills from "./Skills.jsx";
import Services from "./Services.jsx";
import Reviews from "./Reviews.jsx";
import Contact from "./Contact.jsx";
import Footer from "./Footer.jsx";
import ScrollTop from "./ScrollTop.jsx";
import SiteBackdrop from "./three/SiteBackdrop.jsx";
import VisitBeacon from "./VisitBeacon.jsx";
import SeasonLayer from "@frontend/season/SeasonLayer.jsx";
import SeasonToggle from "@frontend/season/SeasonToggle.jsx";
import { useSeason } from "@frontend/season/SeasonProvider.jsx";

export default function Site() {
  const { scrolled, active } = useScrollSpy();
  // The season the site is wearing (spring / summer / autumn / winter, or
  // null) — chosen in /admin → Season theme.
  const { season, colors } = useSeason();

  /* Tell the CSS that JavaScript is running, so the scroll-reveal animations
     may hide content until it scrolls into view (globals.css → "Scroll
     reveals"). Until this runs, hidden content shows itself after 4 seconds.
       "on"   → JS started in time: normal scroll animations.
       "late" → JS started after that 4 s safety timer could have fired:
                skip the entrances so nothing that is already visible gets
                hidden again.
     3500 = a little under the 4 s timer in globals.css — keep them in step. */
  useEffect(() => {
    const root = document.documentElement;
    if (root.dataset.motion) return;
    root.dataset.motion = performance.now() < 3500 ? "on" : "late";
  }, []);

  return (
    // data-season / data-season-colors switch on the season's colours and
    // glow for everything inside this <div> — see "SEASON THEMES" in
    // src/frontend/styles/globals.css.
    <div
      data-season={season ?? undefined}
      data-season-colors={season ? (colors ? "on" : "off") : undefined}
      className="min-h-screen bg-bg text-body font-sans antialiased"
    >
      {/* Fixed 3D layer; everything else stacks above it. Sections keep
          translucent backgrounds so the orb reads through them. */}
      <SiteBackdrop />
      {/* The season's glow + falling leaves / snow / blossom / lights.
          Sits above the 3D backdrop and BEHIND the content below. */}
      <SeasonLayer />
      {/* Invisible: tells the server "someone opened the page" so the visit
          shows up in /admin → Analytics. Delete this line to stop tracking. */}
      <VisitBeacon />
      <div className="relative z-10">
        <Navbar scrolled={scrolled} active={active} />
        <Hero />
        <About />
        <Work />
        <Experience />
        <Skills />
        <Services />
        <Reviews />
        <Contact />
        <Footer />
        <ScrollTop show={scrolled} />
        {/* Bottom-left button: lets the visitor pause the moving effect */}
        <SeasonToggle />
      </div>
    </div>
  );
}
