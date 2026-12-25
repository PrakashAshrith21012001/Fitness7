"use client";

import { useRef } from "react";
import { gsap, prefersReducedMotion, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { marquee } from "./content";

/** The strip of programmes drifts left on its own; scroll and it speeds up, leans, and runs the way you are going. */
export function EdMarquee() {
  const root = useRef<HTMLDivElement>(null);
  const items = [...marquee, ...marquee];
  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const track = root.current!.querySelector<HTMLElement>(".ed-marquee-track")!;
      const run = gsap.fromTo(track, { xPercent: 0 }, { xPercent: -50, duration: 38, ease: "none", repeat: -1 });
      run.totalTime(38 * 50); // room to run backwards
      const skew = gsap.quickTo(track, "skewX", { duration: 0.5, ease: "power3.out" });
      let dir = 1;
      ScrollTrigger.create({
        trigger: root.current,
        start: "top bottom",
        end: "bottom top",
        onUpdate: (self) => {
          const v = self.getVelocity();
          if (Math.abs(v) > 40) dir = v < 0 ? -1 : 1;
          const push = Math.min(7, Math.abs(v) / 260);
          skew(gsap.utils.clamp(-9, 9, -v / 260));
          gsap.killTweensOf(run);
          gsap.timeline().to(run, { timeScale: dir * (1 + push), duration: 0.2 }).to(run, { timeScale: dir, duration: 1.2, ease: "power2.out" });
          gsap.delayedCall(0.18, () => skew(0));
        },
      });
    },
    { scope: root },
  );
  return (
    <div ref={root} className="ed-marquee" aria-hidden>
      <div className="ed-marquee-track">
        {[...items, ...items].map((t, i) => (
          <span key={i}>{t}</span>
        ))}
      </div>
    </div>
  );
}
