"use client";

import { useRef } from "react";
import { gsap, prefersReducedMotion, useGSAP } from "@/lib/gsap";
import { story } from "./content";

/**
 * Problem, then solution. The paragraph names why people quit and fills in
 * word by word as you scroll; the five cards that rise beneath it are what
 * Fitness 7 does about it, each with its benefit, and each one takes you to
 * the part of the page that proves it.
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
        // The cards start as one stacked deck in the middle and are dealt out as you scroll.
        const row = root.current!.querySelector<HTMLElement>(".ed-cards")!;
        cards.forEach((c, i) => {
          const d = i - (cards.length - 1) / 2;
          gsap.fromTo(
            c,
            { x: () => row.clientWidth / 2 - (c.offsetLeft + c.offsetWidth / 2) + d * 14, y: 190 + Math.abs(d) * 10, rotation: d * 7, scale: 0.82, zIndex: 10 - Math.round(Math.abs(d) * 2) },
            { x: 0, y: 0, rotation: 0, scale: 1, ease: "power2.out", scrollTrigger: { trigger: row, start: "top 84%", end: "top 24%", scrub: 0.7, invalidateOnRefresh: true } },
          );
        });
        // Each one tilts toward the cursor, with a moving shine.
        const off = cards.map((c) => {
          gsap.set(c, { transformPerspective: 900 });
          const rx = gsap.quickTo(c, "rotationX", { duration: 0.6, ease: "power3.out" });
          const ry = gsap.quickTo(c, "rotationY", { duration: 0.6, ease: "power3.out" });
          const move = (e: PointerEvent) => {
            const b = c.getBoundingClientRect();
            const nx = (e.clientX - b.left) / b.width, ny = (e.clientY - b.top) / b.height;
            ry((nx - 0.5) * 16);
            rx((0.5 - ny) * 12);
            c.style.setProperty("--gx", `${nx * 100}%`);
            c.style.setProperty("--gy", `${ny * 100}%`);
          };
          const leave = () => { rx(0); ry(0); };
          c.addEventListener("pointermove", move);
          c.addEventListener("pointerleave", leave);
          return () => { c.removeEventListener("pointermove", move); c.removeEventListener("pointerleave", leave); };
        });
        return () => off.forEach((f) => f());
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} className="ed-story" aria-label="Why most people quit, and what we do about it">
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
          <a key={c.id} href={c.href} className={`ed-card${c.hero ? " hero" : ""}`} data-cursor="Go">
            <img src={c.image} alt="" loading="lazy" />
            <i className="shine" aria-hidden />
            <span className="ed-chip"><i />{c.label}</span>
            <span className="cap">
              <b>{c.title}</b>
              <small>{c.sub}</small>
              {c.more ? <span className="more"><span>{c.more}</span></span> : null}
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
