"use client";

import { useRef } from "react";
import { gsap, prefersReducedMotion, useGSAP } from "@/lib/gsap";
import { story } from "./content";

/**
 * "A touch of peach, a whisper of jasmine…" — the paragraph fills in word by
 * word as you scroll, and the five cards rise into a row beneath it, the
 * centre one taller, like the reference's notes.
 */
export function EdStory() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      if (prefersReducedMotion()) {
        gsap.set(".ed-story-lead .w", { opacity: 1 });
        return;
      }
      const words = gsap.utils.toArray<HTMLElement>(".ed-story-lead .w");
      gsap.to(words, {
        opacity: 1,
        stagger: 0.08,
        ease: "none",
        scrollTrigger: { trigger: ".ed-story-lead", start: "top 82%", end: "bottom 40%", scrub: true },
      });
      gsap.from(".ed-story-note", { autoAlpha: 0, y: 20, scrollTrigger: { trigger: ".ed-story-note", start: "top 90%" } });

      const mm = gsap.matchMedia();
      mm.add("(min-width: 861px)", () => {
        const cards = gsap.utils.toArray<HTMLElement>(".ed-card");
        cards.forEach((c, i) => {
          const mid = 1; // the signature card
          const d = i - mid;
          gsap.fromTo(
            c,
            { y: 260 + Math.abs(d) * 70, rotate: d * 2.2, scale: 0.92 },
            { y: 0, rotate: 0, scale: 1, ease: "none", scrollTrigger: { trigger: ".ed-cards", start: "top 100%", end: "top 35%", scrub: 0.6 } },
          );
        });
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} className="ed-story" aria-label="Our story">
      <div className="ed-story-top">
        <p className="ed-eyebrow ed-muted">{story.index}</p>
        <div>
          <p className="ed-story-lead ed-serif">
            {story.lead.split(" ").map((w, i) => (
              <span key={i} className="w">{w} </span>
            ))}
          </p>
          <p className="ed-story-note">{story.note}</p>
        </div>
      </div>

      <div className="ed-cards">
        {story.cards.map((c) => (
          <a key={c.id} href="#programmes" className={`ed-card${c.hero ? " hero" : ""}`} data-cursor="View">
            <img src={c.image} alt="" loading="lazy" />
            <span className="ed-chip"><i />{c.label}</span>
            <span className="cap">
              <b>{c.title}</b>
              <small>{c.sub}</small>
            </span>
          </a>
        ))}
      </div>

      <div className="ed-story-foot ed-eyebrow ed-muted">
        <span>{story.footLeft}</span>
        <span>{story.footRight}</span>
      </div>
    </section>
  );
}
