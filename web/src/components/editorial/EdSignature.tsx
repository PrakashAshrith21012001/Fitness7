"use client";

import { useEffect, useRef, useState } from "react";
import { wa, type Trek } from "@f7/content";
import { gsap, prefersReducedMotion, ScrollSmoother, ScrollTrigger, scrollToTarget, useGSAP } from "@/lib/gsap";
import { programmes } from "./content";
import { BookLink } from "./craft";
import { DotMorph } from "./DotMorph";
import { Arrow } from "./EdShell";

/**
 * One object floating in the
 * middle, its name huge behind it. On a laptop the section holds still while
 * you scroll through Strength → Conditioning → Treks, and the background
 * colour and words change with each while the dumbbell breaks into dots that
 * re-form as a kettlebell, then a mountain. The pills jump straight to one.
 * On phones it is a normal section and the pills do the switching.
 */
export function EdSignature({ nextTrek }: { nextTrek: Trek | null }) {
  const root = useRef<HTMLElement>(null);
  const st = useRef<ScrollTrigger | null>(null);
  const [i, setI] = useState(0);
  const [shown, setShown] = useState(0);
  const [out, setOut] = useState(false);
  const p = programmes[shown];

  // Fade the words out, swap, fade back in.
  useEffect(() => {
    if (i === shown) return;
    setOut(true);
    const t = setTimeout(() => {
      setShown(i);
      setOut(false);
    }, 320);
    return () => clearTimeout(t);
  }, [i, shown]);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const mm = gsap.matchMedia();
      mm.add("(min-width: 861px)", () => {
        st.current = ScrollTrigger.create({
          trigger: root.current,
          start: "top top",
          end: () => `+=${window.innerHeight * 1.8}`,
          pin: true,
          scrub: true,
          onUpdate: (self) => setI(Math.min(programmes.length - 1, Math.floor(self.progress * programmes.length * 0.999))),
        });
        gsap.fromTo(".ed-sig-object", { y: 40 }, { y: -40, ease: "none", scrollTrigger: { trigger: root.current, start: "top top", end: () => `+=${window.innerHeight * 1.8}`, scrub: true } });
        gsap.fromTo(".ed-sig-word", { xPercent: -46 }, { xPercent: -54, ease: "none", scrollTrigger: { trigger: root.current, start: "top bottom", end: () => `+=${window.innerHeight * 2.8}`, scrub: true } });
        return () => {
          st.current = null;
        };
      });
      gsap.from(".ed-sig-object", { autoAlpha: 0, scale: 0.9, duration: 1.4, scrollTrigger: { trigger: root.current, start: "top 70%" } });
      return () => mm.revert();
    },
    { scope: root },
  );

  const pick = (k: number) => {
    const s = st.current;
    if (s) {
      const y = s.start + ((s.end - s.start) * (k + 0.5)) / programmes.length;
      const smoother = ScrollSmoother.get();
      if (smoother) smoother.scrollTo(y, true);
      else window.scrollTo({ top: y, behavior: "smooth" });
    } else setI(k);
  };

  // The menu can ask for a programme by number.
  const pickRef = useRef(pick);
  useEffect(() => { pickRef.current = pick; });
  useEffect(() => {
    const on = (e: Event) => {
      if (!st.current) scrollToTarget("#programmes");
      pickRef.current((e as CustomEvent<number>).detail);
    };
    window.addEventListener("f7:programme", on);
    // Arriving from another page at /programmes#treks and the like.
    const k = programmes.findIndex((x) => `#${x.id}` === window.location.hash);
    const t = k >= 0 ? window.setTimeout(() => {
      if (!st.current) scrollToTarget("#programmes");
      pickRef.current(k);
    }, 700) : undefined;
    return () => {
      window.removeEventListener("f7:programme", on);
      window.clearTimeout(t);
    };
  }, []);

  return (
    <section ref={root} id="programmes" className="ed-sig" style={{ backgroundColor: programmes[i].bg, ["--sig-bg" as string]: programmes[i].bg, ["--sig-ink" as string]: programmes[i].ink }} aria-label="Signature programmes">
      <div className="ed-sig-word" aria-hidden>
        <span className={`ed-swap${out ? " out" : ""}`} style={{ display: "inline-block" }}>{p.word}</span>
      </div>

      <div className="ed-sig-inner">
        <div className="ed-sig-object">
          <img src={programmes[0].image} alt="A loaded dumbbell" className={i === 0 ? "" : "off"} loading="lazy" />
          <DotMorph shape={i} photoSrc={programmes[0].image} />
          <span className={`ed-chip ed-swap${out ? " out" : ""}`}><i />{p.tag}</span>
        </div>

        <div className="ed-sig-copy">
          <div className={`ed-swap${out ? " out" : ""}`}>
            <p className="ed-eyebrow" style={{ opacity: 0.8 }}>{p.kicker}</p>
            <h2 className="ed-serif">{p.title[0]}<br />{p.title[1]}</h2>
            <p>{p.body}</p>
          </div>
          <div className="ed-sig-pills" role="group" aria-label="Choose a programme">
            {programmes.map((x, k) => (
              <button key={x.id} type="button" aria-pressed={k === i} onClick={() => pick(k)}>
                <span>{x.pill}</span>
              </button>
            ))}
          </div>
          {p.id === "treks" ? (
            <a className="ed-btn light" href={nextTrek ? wa.trek(nextTrek) : wa.general()} target="_blank" rel="noopener noreferrer">
              {nextTrek ? "Book the next trek" : "Ask about the next trek"}
              <span className="ed-btn-dot"><Arrow /></span>
            </a>
          ) : (
            <BookLink className="ed-btn light" programme={p.id}>
              Try {p.pill.toLowerCase()} free
              <span className="ed-btn-dot"><Arrow /></span>
            </BookLink>
          )}
          <p className={`ed-sig-spec ed-swap${out ? " out" : ""}`}>{p.id === "treks" && nextTrek ? `Next: ${nextTrek.title} · ${nextTrek.month} · ${nextTrek.slotsLeft} slots left` : p.spec}</p>
        </div>
      </div>

      <p className="ed-sig-foot"><span className="cr-shimmer">Scroll to explore the programmes · Strength, Conditioning, Treks</span></p>
    </section>
  );
}
