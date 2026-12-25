"use client";

import { useRef } from "react";
import { wa } from "@f7/content";
import { gsap, prefersReducedMotion, useGSAP } from "@/lib/gsap";
import { closing } from "./content";
import { Arrow } from "./EdShell";
import { ParallaxImg } from "./Parallax";

/** The final ask for anyone still on the fence: the benefit, one action. */
export function EdClosing() {
  const root = useRef<HTMLElement>(null);
  // The summit opens from a framed window to the full screen as you arrive.
  useGSAP(() => {
    if (prefersReducedMotion()) return;
    gsap.fromTo(".ed-closing-view", { clipPath: "inset(14% 16% 14% 16% round 28px)" }, { clipPath: "inset(0% 0% 0% 0% round 0px)", ease: "none", scrollTrigger: { trigger: root.current, start: "top 85%", end: "top 10%", scrub: true } });
    gsap.from(".ed-closing-copy > *", { autoAlpha: 0, y: 34, stagger: 0.09, duration: 1.1, ease: "expo.out", scrollTrigger: { trigger: root.current, start: "top 35%" } });
  }, { scope: root });
  return (
    <section ref={root} className="ed-closing" aria-label="Book a free session">
      <div className="ed-closing-view">
        <ParallaxImg src={closing.image} alt="Trekkers on a summit above the clouds at sunrise" amount={16} />
      </div>
      <div className="ed-closing-copy">
        <p className="ed-eyebrow" style={{ opacity: 0.8 }}>{closing.kicker}</p>
        <h2 className="ed-serif">{closing.title[0]}<br />{closing.title[1]}</h2>
        <p className="ed-closing-body">Walk in, train a full session with a coach, decide after. No card, no sign-up.</p>
        <a className="ed-btn light beam" href={wa.trial()} target="_blank" rel="noopener noreferrer" data-cursor="Book">
          {closing.cta}
          <span className="ed-btn-dot" style={{ background: "var(--ed-cream)" }}><Arrow /></span>
        </a>
      </div>
    </section>
  );
}
