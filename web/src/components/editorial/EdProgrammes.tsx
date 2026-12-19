"use client";

import { useRef } from "react";
import { wa, type Trek } from "@f7/content";
import { gsap, prefersReducedMotion, useGSAP } from "@/lib/gsap";
import { programmes } from "./content";
import { Arrow } from "./EdShell";

const inr = (n: number) => "₹" + n.toLocaleString("en-IN");

/**
 * What you can do here, as three cards you can compare at a glance: what it
 * is, when it runs, and one action each. The trek card carries the real next
 * trek (date, slots left) from the trek list.
 */
export function EdProgrammes({ nextTrek }: { nextTrek: Trek | null }) {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const q = gsap.utils.selector(root);
      gsap.fromTo(q(".ed-progs-head > *"), { y: 24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: 0.08, duration: 1.1, ease: "expo.out", scrollTrigger: { trigger: root.current, start: "top 72%" } });
      gsap.fromTo(q(".ed-prog"), { y: 60, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: 0.1, duration: 1.2, ease: "expo.out", scrollTrigger: { trigger: q(".ed-progs-grid")[0], start: "top 80%" } });
    },
    { scope: root },
  );

  return (
    <section ref={root} id="programmes" className="ed-progs" aria-label="Programmes">
      <div className="ed-progs-head">
        <p className="ed-eyebrow ed-muted">Programmes</p>
        <h2 className="ed-serif">Three ways to <em className="ed-italic">train here.</em></h2>
        <p>All three are coached and included in every membership. Treks have a members&apos; price.</p>
      </div>

      <div className="ed-progs-grid">
        {programmes.map((p) => {
          const trek = p.id === "treks" ? nextTrek : null;
          const href = p.id === "treks" ? (trek ? wa.trek(trek) : wa.general()) : wa.class(p.pill);
          const cta = p.id === "treks" ? (trek ? "Book a trek slot" : "Ask about the next trek") : `Try ${p.pill.toLowerCase()} free`;
          return (
            <article key={p.id} className="ed-prog" style={{ background: p.bg, color: p.ink }}>
              <div className="top">
                <span className="tag">{p.tag}</span>
                <span className="kick">{p.kicker}</span>
              </div>
              <h3 className="ed-serif">{p.title[0]}<br />{p.title[1]}</h3>
              <p className="body">{p.body}</p>
              {trek ? (
                <div className="trek">
                  <small>Next trek · {trek.month}</small>
                  <b>{trek.title}</b>
                  <span>{trek.distanceKm} km · {trek.difficulty} · members {inr(trek.memberPriceINR)} · <strong>{trek.slotsLeft} slots left</strong></span>
                </div>
              ) : (
                <p className="spec">{p.spec}</p>
              )}
              <a className="ed-prog-cta" href={href} target="_blank" rel="noopener noreferrer">
                {cta}
                <span className="ed-btn-dot"><Arrow /></span>
              </a>
            </article>
          );
        })}
      </div>
    </section>
  );
}
