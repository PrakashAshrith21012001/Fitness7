"use client";

import { useRef } from "react";
import { Car, DoorOpen, Dumbbell, HeartPulse, Snowflake, Sparkles, Users, Zap, type LucideIcon } from "lucide-react";
import { facilities } from "@f7/content";
import { gsap, prefersReducedMotion, useGSAP } from "@/lib/gsap";

const ICONS: Record<string, LucideIcon> = { Dumbbell, HeartPulse, Zap, Users, Sparkles, DoorOpen, Car, Snowflake };

/**
 * The real floor. These two photos are the gym itself (from its Google
 * listing), so they answer the first question a visitor has: what is it
 * actually like inside? The facilities list beside them does the rest.
 */
export function EdFloor() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const q = gsap.utils.selector(root);
      gsap.fromTo(q(".ed-floor-head > *"), { y: 24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: 0.08, duration: 1.1, ease: "expo.out", scrollTrigger: { trigger: root.current, start: "top 72%" } });
      gsap.fromTo(q(".ed-floor-photos figure"), { clipPath: "inset(10% 10% 10% 10% round 14px)" }, { clipPath: "inset(0% 0% 0% 0% round 14px)", stagger: 0.12, duration: 1.4, ease: "expo.inOut", scrollTrigger: { trigger: q(".ed-floor-photos")[0], start: "top 78%" } });
      gsap.fromTo(q(".ed-floor-list li"), { y: 18, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: 0.05, duration: 0.9, ease: "expo.out", scrollTrigger: { trigger: q(".ed-floor-list")[0], start: "top 82%" } });
    },
    { scope: root },
  );

  return (
    <section ref={root} id="floor" className="ed-floor" aria-label="Inside the gym">
      <div className="ed-floor-head">
        <p className="ed-eyebrow ed-muted">Inside Fitness 7</p>
        <h2 className="ed-serif">This is the <em className="ed-italic">real</em> floor.</h2>
        <p>No stock photos here. This is our gym on the third floor of TS Square: air-conditioned, well kept, with room to train at 6 AM or 9 PM.</p>
      </div>

      <div className="ed-floor-photos">
        <figure className="wide">
          <img src="/gym/floor-wide.jpg" alt="The Fitness 7 gym floor: machines, a green turf strip and cardio equipment under strip lights" loading="lazy" />
          <figcaption>Machines, cardio and the turf strip</figcaption>
        </figure>
        <figure className="tall">
          <img src="/gym/free-weights.jpg" alt="The free weights area at Fitness 7: dumbbell racks, benches and mirrors" loading="lazy" />
          <figcaption>Free weights</figcaption>
        </figure>
      </div>

      <ul className="ed-floor-list">
        {facilities.map((f) => {
          const Icon = ICONS[f.icon] ?? Dumbbell;
          return (
            <li key={f.name}>
              <span className="ic"><Icon size={18} strokeWidth={1.8} aria-hidden /></span>
              <span><b>{f.name}</b><small>{f.detail}</small></span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
