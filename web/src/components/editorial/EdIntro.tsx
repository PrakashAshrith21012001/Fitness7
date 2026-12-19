"use client";

import { useEffect, useRef, useState } from "react";
import { gsap, ScrollSmoother } from "@/lib/gsap";
import { F7Mark } from "./F7Mark";

/**
 * The opening: a dark screen where the Fitness 7 logo builds itself (the
 * striped F slides in, the letters rise, the lime 7 slashes down with its
 * swoosh), a lime line fills while the hero photo loads, then the logo flies
 * down and lands exactly on the hero's giant wordmark as the screen lifts.
 *
 * Plays once per visit. Skipped for reduced motion. The inline script decides
 * before first paint (adds `f7-intro` to <html>), so there is no flash of the
 * page underneath, and the hero knows to wait for the landing.
 *
 * Events for the hero: `f7:land` when the flight starts, `f7:intro-done` when
 * the logo has landed and the intro is gone.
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

    // Resolve when the hero photo is ready (or after 2.5 s, whichever first).
    const heroReady = new Promise<void>((resolve) => {
      const img = document.querySelector<HTMLImageElement>(".ed-hero-img");
      if (!img || (img.complete && img.naturalWidth)) return resolve();
      const done = () => resolve();
      img.addEventListener("load", done, { once: true });
      img.addEventListener("error", done, { once: true });
      setTimeout(done, 1400);
    });

    const pieces = q(".f7m-p");
    const F = pieces[0];
    const letters = pieces.slice(1, -1);
    const last = pieces[pieces.length - 1] as unknown as SVGGElement | undefined;
    const swoosh = last?.querySelector("path:first-child");
    const seven = last?.querySelector("path.f7m-lime");

    const build = gsap.timeline({ defaults: { ease: "expo.out" } });
    build
      .fromTo(q(".ed-intro-glow"), { scale: 0.6, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 1.4 }, 0)
      .fromTo(F, { x: -260, skewX: -20, autoAlpha: 0 }, { x: 0, skewX: 0, autoAlpha: 1, duration: 0.9 }, 0.05)
      .fromTo(letters, { y: 230 }, { y: 0, duration: 0.8, stagger: 0.045 }, 0.15)
      .fromTo(seven ?? [], { x: 160, y: -260, rotate: 12, autoAlpha: 0, transformOrigin: "50% 50%" }, { x: 0, y: 0, rotate: 0, autoAlpha: 1, duration: 0.8, ease: "back.out(1.6)" }, 0.5)
      .fromTo(swoosh ?? [], { scale: 0, autoAlpha: 0, transformOrigin: "0% 100%" }, { scale: 1, autoAlpha: 1, duration: 0.6, ease: "expo.out" }, 0.68)
      .fromTo(q(".ed-intro-sub span"), { yPercent: 110 }, { yPercent: 0, duration: 0.6, stagger: 0.025 }, 0.75)
      .fromTo(q(".ed-intro-bar i"), { scaleX: 0 }, { scaleX: 0.7, duration: 0.8, ease: "power2.out" }, 0.75)
      .set(q(".ed-intro-stage"), { opacity: 1 }, 0);

    let land: gsap.core.Timeline | null = null;
    let cancelled = false;

    Promise.all([heroReady, new Promise<void>((r) => build.eventCallback("onComplete", () => r()))]).then(() => {
      if (cancelled) return;
      const mark = q(".ed-intro-mark")[0] as HTMLElement;
      const target = document.querySelector<HTMLElement>(".ed-hero-word .f7m");
      const a = mark.getBoundingClientRect();
      const b = target?.getBoundingClientRect();

      land = gsap.timeline({
        defaults: { ease: "expo.inOut" },
        onComplete: () => {
          try {
            sessionStorage.setItem("f7-intro", "1");
          } catch {}
          html.classList.remove("f7-intro");
          html.style.overflow = "";
          smoother?.paused(false);
          window.dispatchEvent(new CustomEvent("f7:intro-done"));
          setGone(true);
        },
      });
      land
        .to(q(".ed-intro-bar i"), { scaleX: 1, duration: 0.25, ease: "power2.inOut" })
        .to(q(".ed-intro-sub, .ed-intro-bar"), { autoAlpha: 0, y: -10, duration: 0.25, ease: "power2.in" }, 0.12)
        .add(() => {
          window.dispatchEvent(new CustomEvent("f7:land"));
        }, 0.2)
        .to(q(".ed-intro-panel"), { clipPath: "inset(0% 0% 100% 0%)", duration: 1.15 }, 0.2)
        .to(q(".ed-intro-glow"), { autoAlpha: 0, duration: 0.6 }, "<");
      if (b && b.width > 0) {
        land.to(
          mark,
          {
            x: b.left - a.left,
            y: b.top - a.top,
            scale: b.width / a.width,
            duration: 1.2,
            transformOrigin: "0 0",
          },
          "<",
        );
      } else {
        land.to(mark, { autoAlpha: 0, duration: 0.6 }, "<");
      }
    });

    return () => {
      cancelled = true;
      build.kill();
      land?.kill();
      html.style.overflow = "";
      smoother?.paused(false);
    };
  }, []);

  if (gone) return <script dangerouslySetInnerHTML={{ __html: DECIDE }} suppressHydrationWarning />;

  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: DECIDE }} suppressHydrationWarning />
      <div ref={root} className="ed-intro" aria-hidden>
        <div className="ed-intro-panel">
          <div className="ed-intro-glow" />
        </div>
        <div className="ed-intro-stage">
          <div className="ed-intro-mark">
            <F7Mark />
          </div>
          <p className="ed-intro-sub">
            {"Gym Unisex · Dharmapuri".split("").map((c, k) => (
              <span key={k}>{c === " " ? "\u00a0" : c}</span>
            ))}
          </p>
          <div className="ed-intro-bar"><i /></div>
        </div>
      </div>
    </>
  );
}
