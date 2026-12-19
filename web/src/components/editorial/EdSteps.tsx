"use client";

import { useEffect, useRef, useState } from "react";
import { gsap, prefersReducedMotion, useGSAP } from "@/lib/gsap";
import { wa } from "@f7/content";
import { steps } from "./content";
import { Arrow } from "./EdShell";

/** "A feeling, in three notes" → "A plan, in three steps". The picture follows the step you pick; it moves on by itself until you touch it. */
export function EdSteps() {
  const root = useRef<HTMLElement>(null);
  const [i, setI] = useState(0);
  const [auto, setAuto] = useState(true);

  useEffect(() => {
    if (!auto) return;
    const t = setInterval(() => setI((k) => (k + 1) % steps.items.length), 5200);
    return () => clearInterval(t);
  }, [auto]);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      gsap.from(".ed-steps-media", { clipPath: "inset(12% 12% 12% 12% round 8px)", duration: 1.6, ease: "expo.inOut", scrollTrigger: { trigger: root.current, start: "top 75%" } });
      gsap.from(".ed-steps .ed-line-mask > span", { yPercent: 110, stagger: 0.1, duration: 1.2, scrollTrigger: { trigger: root.current, start: "top 70%" } });
      gsap.from(".ed-step", { autoAlpha: 0, y: 20, stagger: 0.08, duration: 1, scrollTrigger: { trigger: root.current, start: "top 65%" } });
    },
    { scope: root },
  );

  return (
    <section ref={root} className="ed-steps" aria-label="How it begins">
      <div className="ed-steps-media">
        {steps.items.map((s, k) => (
          <img key={s.n} src={s.image} alt={k === i ? s.name : ""} className={k === i ? "" : "off"} loading="lazy" />
        ))}
        <span className="tagline">{steps.items[i].n} · {steps.items[i].detail}</span>
      </div>
      <div>
        <p className="ed-eyebrow ed-muted">{steps.index}</p>
        <h2 className="ed-serif">
          {steps.title.map((l) => (
            <span key={l} className="ed-line-mask"><span>{l}</span>{" "}</span>
          ))}
        </h2>
        {steps.items.map((s, k) => (
          <button
            key={s.n}
            type="button"
            className="ed-step"
            aria-pressed={k === i}
            onClick={() => {
              setAuto(false);
              setI(k);
            }}
          >
            <span className="n">{s.n}</span>
            <span>
              <span className="t">{s.name}</span>
              <span className="l">{s.line}</span>
            </span>
            <span className="dot" />
          </button>
        ))}
        <a className="ed-btn lime ed-steps-cta" href={wa.trial()} target="_blank" rel="noopener noreferrer" data-cursor="Book">
          Start with step one
          <span className="ed-btn-dot"><Arrow /></span>
        </a>
      </div>
    </section>
  );
}
