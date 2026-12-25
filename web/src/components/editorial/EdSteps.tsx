"use client";

import { useEffect, useRef, useState } from "react";
import { gsap, prefersReducedMotion, useGSAP } from "@/lib/gsap";
import { steps } from "./content";
import { IconSwap } from "./craft";
import { FxImage } from "./FxImage";

/** "A feeling, in three notes" → "A plan, in three steps". The picture follows the step you pick; it moves on by itself until you touch it. */
export function EdSteps() {
  const root = useRef<HTMLElement>(null);
  const [i, setI] = useState(0);
  const [auto, setAuto] = useState(true);

  // Moves on by itself only while it is on screen, so step one is always seen first.
  useEffect(() => {
    if (!auto || !root.current) return;
    let t: number | undefined;
    const io = new IntersectionObserver(([e]) => {
      window.clearInterval(t);
      if (e.isIntersecting) t = window.setInterval(() => setI((k) => (k + 1) % steps.items.length), 5600);
    }, { threshold: 0.35 });
    io.observe(root.current);
    return () => {
      io.disconnect();
      window.clearInterval(t);
    };
  }, [auto]);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      gsap.from(".ed-steps .ed-line-mask > span", { yPercent: 110, stagger: 0.1, duration: 1.2, scrollTrigger: { trigger: root.current, start: "top 70%" } });
      gsap.from(".ed-step", { autoAlpha: 0, y: 20, stagger: 0.08, duration: 1, scrollTrigger: { trigger: root.current, start: "top 65%" } });
    },
    { scope: root },
  );

  return (
    <section ref={root} className="ed-steps" aria-label="How it begins">
      <div className="ed-steps-media">
        <FxImage images={steps.items.map((s) => ({ src: s.image, alt: s.name }))} index={i} />
        <svg width="0" height="0" aria-hidden style={{ position: "absolute" }}>
          <filter id="f7-lens" colorInterpolationFilters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency=".012" numOctaves="1" seed="4" result="n" />
            <feGaussianBlur in="n" stdDeviation="2" result="s" />
            <feDisplacementMap in="SourceGraphic" in2="s" scale="46" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </svg>
        <button type="button" className="cr-glass" onClick={() => setAuto((a) => !a)} aria-label={auto ? "Pause the steps" : "Play the steps"}>
          <IconSwap
            on={auto}
            a={<svg viewBox="0 0 16 16" fill="currentColor"><path d="M4.500 2.800v10.400a.6.6 0 0 0 .9.500l8.300-5.200a.6.6 0 0 0 0-1L5.400 2.300a.6.6 0 0 0-.9.500Z" /></svg>}
            b={<svg viewBox="0 0 16 16" fill="currentColor"><rect x="3.500" y="2.500" width="3.200" height="11" rx="1" /><rect x="9.300" y="2.500" width="3.200" height="11" rx="1" /></svg>}
          />
        </button>
        <span className="tagline">{steps.items[i].n} · {steps.items[i].detail}</span>
      </div>
      <div>
        <p className="ed-eyebrow ed-muted">{steps.index}</p>
        <h2 className="ed-serif">
          {steps.title.map((l) => (
            <span key={l} className="ed-line-mask"><span>{l}</span></span>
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
      </div>
    </section>
  );
}
