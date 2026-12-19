"use client";

import { useRef } from "react";
import { reviews, wa } from "@f7/content";
import { gsap, prefersReducedMotion, useGSAP } from "@/lib/gsap";
import { hero } from "./content";
import { Arrow } from "./EdShell";
import { F7Mark } from "./F7Mark";

/**
 * Opening scene. After the intro, the photo opens from a framed window, the
 * headline rises line by line, and the intro's logo lands as the giant
 * wordmark. Without the intro (second visit), the wordmark climbs out of the
 * bottom edge instead. On scroll the photo drifts and the word keeps rising.
 * On desktop the photo leans away from the cursor and the button pulls toward it.
 */
export function EdHero() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const q = gsap.utils.selector(root);
      const intro = document.documentElement.classList.contains("f7-intro");

      // The opening reveal: photo opens from a framed window, headline rises.
      const reveal = (withWord: boolean) => {
        const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
        tl.fromTo(q(".ed-hero-frame"), { clipPath: "inset(14% 10% 20% 10% round 26px)" }, { clipPath: "inset(0% 0% 0% 0% round 0px)", duration: 1.7, ease: "expo.inOut" }, 0)
          .fromTo(q(".ed-hero-img"), { scale: 1.28 }, { scale: 1, duration: 2.3, ease: "expo.inOut" }, 0)
          .fromTo(q(".ed-hero-shade"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 1.4, ease: "power2.out" }, 0.5)
          .fromTo(q(".ed-hero-copy .ed-line-mask > span"), { yPercent: 115, rotate: 3 }, { yPercent: 0, rotate: 0, duration: 1.3, stagger: 0.11 }, intro ? 0.75 : 1.1)
          .fromTo(q(".ed-hero-copy .fade"), { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 1.1, stagger: 0.09 }, intro ? 1.0 : 1.35)
          .fromTo(q(".ed-hero-meta"), { autoAlpha: 0, y: 10 }, { autoAlpha: 0.85, y: 0, duration: 1 }, intro ? 1.25 : 1.6);
        if (withWord) tl.fromTo(q(".ed-hero-word .f7m-p"), { y: 240 }, { y: 0, duration: 1.6, stagger: 0.06 }, 0.95);
        return tl;
      };

      if (intro) {
        // Hold the hero closed under the intro; the intro's logo lands on the wordmark.
        gsap.set(q(".ed-hero-frame"), { clipPath: "inset(14% 10% 20% 10% round 26px)" });
        gsap.set(q(".ed-hero-img"), { scale: 1.28 });
        gsap.set(q(".ed-hero-copy .ed-line-mask > span"), { yPercent: 115 });
        gsap.set(q(".ed-hero-copy .fade, .ed-hero-meta, .ed-hero-shade"), { autoAlpha: 0 });
        gsap.set(q(".ed-hero-word"), { autoAlpha: 0 });
        const onLand = () => reveal(false);
        const onDone = () => {
          gsap.set(q(".ed-hero-word"), { autoAlpha: 1 });
          // a small settle on the lime 7 once the logo is home
          const seven = q(".ed-hero-word .f7m-p:last-child");
          gsap.fromTo(seven, { y: -14 }, { y: 0, duration: 0.9, ease: "elastic.out(1, 0.45)" });
        };
        window.addEventListener("f7:land", onLand, { once: true });
        window.addEventListener("f7:intro-done", onDone, { once: true });
      } else {
        reveal(true);
      }

      // Scroll: the photo drifts, the wordmark keeps rising, the copy steps back.
      const st = { trigger: root.current, start: "top top", end: "bottom top", scrub: true } as const;
      gsap.to(q(".ed-hero-img"), { yPercent: 10, ease: "none", scrollTrigger: st });
      gsap.to(q(".ed-hero-word"), { yPercent: -38, ease: "none", scrollTrigger: st });
      gsap.to(q(".ed-hero-copy"), { y: -80, autoAlpha: 0, ease: "none", scrollTrigger: { ...st, end: "60% top" } });

      // Desktop only: the photo leans away from the cursor, the button pulls toward it.
      const mm = gsap.matchMedia();
      mm.add("(hover: hover) and (pointer: fine) and (min-width: 861px)", () => {
        const sec = root.current!;
        const pic = q(".ed-hero-frame picture")[0] as HTMLElement;
        const copy = q(".ed-hero-copy .ed-hero-inner")[0] as HTMLElement;
        const btn = q(".ed-hero-copy .ed-btn")[0] as HTMLElement;
        const px = gsap.quickTo(pic, "x", { duration: 1.2, ease: "power3.out" });
        const py = gsap.quickTo(pic, "y", { duration: 1.2, ease: "power3.out" });
        const cx = gsap.quickTo(copy, "x", { duration: 1.4, ease: "power3.out" });
        const cy = gsap.quickTo(copy, "y", { duration: 1.4, ease: "power3.out" });
        const bx = gsap.quickTo(btn, "x", { duration: 0.6, ease: "power3.out" });
        const by = gsap.quickTo(btn, "y", { duration: 0.6, ease: "power3.out" });
        gsap.set(pic, { scale: 1.04 });
        const move = (e: PointerEvent) => {
          const r = sec.getBoundingClientRect();
          const nx = (e.clientX - r.left) / r.width - 0.5;
          const ny = (e.clientY - r.top) / r.height - 0.5;
          px(nx * -22);
          py(ny * -14);
          cx(nx * 8);
          cy(ny * 5);
          const b = btn.getBoundingClientRect();
          const dx = e.clientX - (b.left + b.width / 2);
          const dy = e.clientY - (b.top + b.height / 2);
          if (Math.hypot(dx, dy) < 120) {
            bx(dx * 0.22);
            by(dy * 0.3);
          } else {
            bx(0);
            by(0);
          }
        };
        const leave = () => {
          px(0); py(0); cx(0); cy(0); bx(0); by(0);
        };
        sec.addEventListener("pointermove", move);
        sec.addEventListener("pointerleave", leave);
        return () => {
          sec.removeEventListener("pointermove", move);
          sec.removeEventListener("pointerleave", leave);
        };
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} id="top" className="ed-hero" aria-label="Fitness 7 Gym Unisex">
      <div className="ed-hero-frame">
        <picture>
          <source media="(max-width: 860px)" srcSet={hero.imageMobile} />
          <img className="ed-hero-img" src={hero.image} alt="A member doing battle-rope waves at Fitness 7" fetchPriority="high" />
        </picture>
        <div className="ed-hero-shade" />
      </div>

      <div className="ed-hero-copy">
        <div className="ed-hero-inner">
        <p className="ed-eyebrow fade">{hero.kicker}</p>
        <h1 className="ed-serif">
          {hero.title.map((l) => (
            <span key={l} className="ed-line-mask"><span>{l}</span></span>
          ))}
        </h1>
        <p className="fade">{hero.body}</p>
        <a className="ed-btn light fade" href={wa.trial()} target="_blank" rel="noopener noreferrer">
          {hero.cta}
          <span className="ed-btn-dot" style={{ background: "var(--ed-cream)" }}><Arrow /></span>
        </a>
        <div className="ed-hero-meta">
          <span className="stars">★★★★★</span>
          <span>{reviews.rating.toFixed(1)} · {reviews.count} Google reviews</span>
        </div>
        </div>
      </div>


      <div className="ed-hero-word">
        <F7Mark />
      </div>
    </section>
  );
}
