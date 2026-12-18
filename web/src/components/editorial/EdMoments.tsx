"use client";

import { useRef } from "react";
import { gsap, prefersReducedMotion, ScrollSmoother, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { moments } from "./content";

/**
 * "Collected in golden light" — the dark gallery. On a laptop the section
 * holds and the row of photos slides sideways as you scroll, each photo
 * drifting inside its frame. On a phone it is a swipeable row.
 */
export function EdMoments() {
  const root = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const st = useRef<ScrollTrigger | null>(null);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const mm = gsap.matchMedia();
      mm.add("(min-width: 861px)", () => {
        const el = track.current!;
        const dist = () => el.scrollWidth - window.innerWidth;
        const tween = gsap.to(el, {
          x: () => -dist(),
          ease: "none",
          scrollTrigger: {
            trigger: root.current,
            start: "top top",
            end: () => `+=${dist()}`,
            pin: true,
            scrub: 0.8,
            invalidateOnRefresh: true,
            onUpdate: (self) => gsap.set(".ed-moments-rule i", { width: `${self.progress * 100}%` }),
          },
        });
        st.current = tween.scrollTrigger ?? null;
        gsap.utils.toArray<HTMLElement>(".ed-moment img").forEach((img) => {
          gsap.fromTo(img, { xPercent: -6 }, { xPercent: 6, ease: "none", scrollTrigger: { trigger: img.closest(".ed-moment"), containerAnimation: tween, start: "left right", end: "right left", scrub: true } });
        });
        return () => {
          st.current = null;
        };
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  const step = (dir: 1 | -1) => {
    const s = st.current;
    if (s) {
      const per = (s.end - s.start) / (moments.items.length - 1);
      const y = Math.max(s.start, Math.min(s.end, window.scrollY + dir * per));
      const smoother = ScrollSmoother.get();
      if (smoother) smoother.scrollTo(y, true);
      else window.scrollTo({ top: y, behavior: "smooth" });
    } else track.current?.scrollBy({ left: dir * track.current.clientWidth * 0.7, behavior: "smooth" });
  };

  const Intro = ({ mobile }: { mobile?: boolean }) => (
    <div className="ed-moments-intro" style={mobile ? undefined : undefined}>
      <p className="ed-eyebrow" style={{ opacity: 0.65 }}>{moments.index}</p>
      <h2 className="ed-serif">{moments.title[0]}<br />{moments.title[1]}</h2>
      <p>{moments.body}</p>
      <div className="ed-arrows">
        <button type="button" aria-label="Previous" onClick={() => step(-1)}>
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M13 8H3M7 4L3 8l4 4" /></svg>
        </button>
        <button type="button" aria-label="Next" onClick={() => step(1)}>
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M3 8h10M9 4l4 4-4 4" /></svg>
        </button>
      </div>
    </div>
  );

  return (
    <section ref={root} id="moments" className="ed-moments" aria-label="Moments from the floor">
      <div className="ed-moments-pin">
        <div className="ed-moments-mobile-intro"><Intro mobile /></div>
        <div ref={track} className="ed-moments-track">
          <Intro />
          {moments.items.map((m) => (
            <figure key={m.n} className={`ed-moment${m.arch ? " arch" : ""}`} data-cursor="View" style={{ margin: 0 }}>
              <div className="ph"><img src={m.image} alt={m.title} loading="lazy" /></div>
              <figcaption className="meta">
                <span className="n">{m.n}</span>
                <span><b>{m.title}</b><small>{m.by}</small></span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
      <div className="ed-moments-rule"><i /></div>
    </section>
  );
}
