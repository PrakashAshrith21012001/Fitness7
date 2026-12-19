"use client";

import { useEffect, useRef, useState } from "react";
import { gsap, ScrollSmoother } from "@/lib/gsap";
import { F7Mark } from "./F7Mark";

/**
 * The opening, after the Velora reference: a quiet cream screen with the
 * Fitness 7 mark, a hairline and an italic line. It holds for a breath while
 * the hero photo loads, then the screen lifts away like a page and the hero
 * photo wipes up inside its frame (the hero does that part, on `f7:land`).
 *
 * Plays once per visit and is skipped for reduced motion. The inline script
 * decides before first paint (adds `f7-intro` to <html>), so there is no flash
 * of the page underneath and the hero knows to wait.
 */

const DECIDE = `(function(){try{var d=document.documentElement;if(window.matchMedia('(prefers-reduced-motion: reduce)').matches||sessionStorage.getItem('f7-intro')){d.classList.add('f7-intro-skip')}else{d.classList.add('f7-intro')}}catch(e){document.documentElement.classList.add('f7-intro-skip')}})();`;

export function EdIntro() {
  const root = useRef<HTMLDivElement>(null);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const html = document.documentElement;
    const el = root.current;
    if (!el || !html.classList.contains("f7-intro")) {
      setGone(true);
      return;
    }

    const q = gsap.utils.selector(el);
    const smoother = ScrollSmoother.get();
    smoother?.paused(true);
    html.style.overflow = "hidden";

    const heroReady = new Promise<void>((resolve) => {
      const img = document.querySelector<HTMLImageElement>(".ed-hero-img");
      if (!img || (img.complete && img.naturalWidth)) return resolve();
      const done = () => resolve();
      img.addEventListener("load", done, { once: true });
      img.addEventListener("error", done, { once: true });
      setTimeout(done, 1600);
    });

    const show = gsap.timeline({ defaults: { ease: "power3.out" } });
    show
      .set(q(".ed-intro-stage"), { opacity: 1 }, 0)
      .fromTo(q(".ed-intro-mark"), { y: 14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.9 }, 0.05)
      .fromTo(q(".ed-intro-place"), { y: 8, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.7 }, 0.3)
      .fromTo(q(".ed-intro-rule"), { scaleX: 0 }, { scaleX: 1, duration: 0.8, ease: "expo.inOut" }, 0.4)
      .fromTo(q(".ed-intro-tag"), { y: 8, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.7 }, 0.6)
      .fromTo(q(".ed-intro-small"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6 }, 0.8)
      .to({}, { duration: 0.35 });

    let out: gsap.core.Timeline | null = null;
    let cancelled = false;

    Promise.all([heroReady, new Promise<void>((r) => show.eventCallback("onComplete", () => r()))]).then(() => {
      if (cancelled) return;
      out = gsap.timeline({
        onComplete: () => {
          try {
            sessionStorage.setItem("f7-intro", "1");
          } catch {}
          html.classList.remove("f7-intro");
          html.style.overflow = "";
          smoother?.paused(false);
          setGone(true);
        },
      });
      out
        .to(q(".ed-intro-stage"), { autoAlpha: 0, y: -10, duration: 0.45, ease: "power2.in" })
        .add(() => {
          window.dispatchEvent(new CustomEvent("f7:land"));
        })
        // the cream screen lifts away like a page, revealing the dark hero underneath
        .to(q(".ed-intro-panel"), { yPercent: -100, duration: 1.05, ease: "expo.inOut" }, "<");
    });

    return () => {
      cancelled = true;
      show.kill();
      out?.kill();
      html.style.overflow = "";
      smoother?.paused(false);
    };
  }, []);

  if (gone) return <script dangerouslySetInnerHTML={{ __html: DECIDE }} suppressHydrationWarning />;

  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: DECIDE }} suppressHydrationWarning />
      <div ref={root} className="ed-intro" aria-hidden>
        <div className="ed-intro-panel" />
        <div className="ed-intro-stage">
          <div className="ed-intro-mark">
            <F7Mark />
          </div>
          <p className="ed-intro-place">Dharmapuri</p>
          <span className="ed-intro-rule" />
          <p className="ed-intro-tag">The quiet strength of early mornings</p>
          <p className="ed-intro-small">Strength · Conditioning · Treks</p>
        </div>
      </div>
    </>
  );
}
