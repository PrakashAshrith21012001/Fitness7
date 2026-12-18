"use client";

import { useRef } from "react";
import { reviews, wa } from "@f7/content";
import { gsap, prefersReducedMotion, useGSAP } from "@/lib/gsap";
import { hero } from "./content";
import { Arrow } from "./EdShell";

/**
 * Opening scene. A cream page opens like a window onto the golden-hour photo,
 * the headline rises line by line, and the giant "fitness7" word climbs out
 * of the bottom edge. On scroll the photo drifts and the word keeps rising,
 * handing over to the story below.
 */
export function EdHero() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const q = gsap.utils.selector(root);
      const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
      tl.fromTo(q(".ed-hero-frame"), { clipPath: "inset(16% 12% 22% 12% round 22px)" }, { clipPath: "inset(0% 0% 0% 0% round 0px)", duration: 1.8, ease: "expo.inOut" }, 0.15)
        .fromTo(q(".ed-hero-img"), { scale: 1.22 }, { scale: 1, duration: 2.2, ease: "expo.inOut" }, 0.15)
        .fromTo(q(".ed-hero-word .ch"), { yPercent: 105 }, { yPercent: 0, duration: 1.6, stagger: 0.05 }, 1.05)
        .fromTo(q(".ed-hero-copy .ed-line-mask > span"), { yPercent: 110 }, { yPercent: 0, duration: 1.3, stagger: 0.1 }, 1.25)
        .fromTo(q(".ed-hero-copy .fade"), { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 1.1, stagger: 0.08 }, 1.5)
        .fromTo(q(".ed-hero-meta"), { autoAlpha: 0 }, { autoAlpha: 0.85, duration: 1 }, 1.8);

      const st = { trigger: root.current, start: "top top", end: "bottom top", scrub: true } as const;
      gsap.to(q(".ed-hero-img"), { yPercent: 10, ease: "none", scrollTrigger: st });
      gsap.to(q(".ed-hero-word"), { yPercent: -38, ease: "none", scrollTrigger: st });
      gsap.to(q(".ed-hero-copy"), { y: -80, autoAlpha: 0, ease: "none", scrollTrigger: { ...st, end: "60% top" } });
    },
    { scope: root },
  );

  const word = "fitness7";
  return (
    <section ref={root} id="top" className="ed-hero" aria-label="Fitness 7 Gym Unisex">
      <div className="ed-hero-frame">
        <picture>
          <source media="(max-width: 860px)" srcSet={hero.imageMobile} />
          <img className="ed-hero-img" src={hero.image} alt="Training gear on a hilltop above Dharmapuri at sunset" fetchPriority="high" />
        </picture>
        <div className="ed-hero-shade" />
      </div>

      <div className="ed-hero-copy">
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
      </div>

      <div className="ed-hero-meta">
        <span className="stars">★★★★★</span>
        <span>{reviews.rating.toFixed(1)} · {reviews.count} Google reviews</span>
      </div>

      <div className="ed-hero-word" aria-hidden>
        {word.split("").map((c, i) => (
          <span key={i} style={{ display: "inline-block", overflow: "hidden", verticalAlign: "bottom" }}>
            <span className="ch" style={{ display: "inline-block" }}>{c}</span>
          </span>
        ))}
      </div>
    </section>
  );
}
