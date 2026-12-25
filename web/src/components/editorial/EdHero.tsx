"use client";

import { useRef } from "react";
import { reviews, wa, type Trek } from "@f7/content";
import { gsap, prefersReducedMotion, useGSAP } from "@/lib/gsap";
import { hero } from "./content";
import { Arrow } from "./EdShell";
import { F7Mark } from "./F7Mark";
import { FxImage } from "./FxImage";

/**
 * Opening scene, laid out like firstgrade.in: the headline on a clean dark
 * page on the left, and the training photo on the right in a rounded frame
 * with small floating cards around it (coach-led classes, the Google rating,
 * the free first session, the next trek). The photo is shown whole, never
 * stretched, and no text sits on top of it. The giant cream FITNESS 7 rises
 * from the bottom edge behind the photo.
 *
 * When the cream intro lifts, the photo wipes up inside its frame, the cards
 * pop in, the headline rises and the wordmark climbs out. On desktop the
 * frame and cards drift with the cursor at different depths.
 */
export function EdHero({ nextTrek }: { nextTrek: Trek | null }) {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const q = gsap.utils.selector(root);
      const intro = document.documentElement.classList.contains("f7-intro");
      const nav = document.querySelector(".ed-nav");

      const reveal = () => {
        // the photo resolves out of pixels while its frame opens
        gsap.delayedCall(0.35, () => window.dispatchEvent(new Event("f7:hero")));
        const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
        tl.fromTo(q(".ed-hero-frame"), { clipPath: "inset(100% 0% 0% 0% round 22px)" }, { clipPath: "inset(0% 0% 0% 0% round 22px)", duration: 1.2, ease: "power4.inOut" }, 0.15)
          .fromTo(q(".ed-hero-img"), { scale: 1.22 }, { scale: 1, duration: 2, ease: "expo.out" }, 0.25)
          .fromTo(nav, { autoAlpha: 0, y: -12 }, { autoAlpha: 1, y: 0, duration: 1, ease: "power3.out" }, 0.5)
          .fromTo(q(".ed-hero-copy .ed-line-mask > span"), { yPercent: 115 }, { yPercent: 0, duration: 1.2, stagger: 0.1 }, 0.45)
          .fromTo(q(".ed-hero-copy .fade"), { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 1, stagger: 0.08 }, 0.75)
          .fromTo(q(".ed-hero-meta"), { autoAlpha: 0 }, { autoAlpha: 0.85, duration: 1 }, 1.05)
          .fromTo(q(".ed-hero-chip"), { autoAlpha: 0, scale: 0.85, y: 16 }, { autoAlpha: 1, scale: 1, y: 0, duration: 0.9, stagger: 0.12, ease: "back.out(1.7)" }, 1.0)
          .fromTo(q(".ed-hero-word .f7m-p"), { y: 260 }, { y: 0, duration: 1.5, stagger: 0.055 }, 0.8);
        // the cards keep a slow float of their own once they are in
        tl.add(() => {
          q(".ed-hero-chip").forEach((c, k) => {
            gsap.to(c, { y: k % 2 ? 7 : -7, duration: 2.6 + k * 0.4, ease: "sine.inOut", yoyo: true, repeat: -1 });
          });
        });
        return tl;
      };

      gsap.set(q(".ed-hero-frame"), { clipPath: "inset(100% 0% 0% 0% round 22px)" });
      gsap.set(q(".ed-hero-copy .ed-line-mask > span"), { yPercent: 115 });
      gsap.set(q(".ed-hero-copy .fade, .ed-hero-meta, .ed-hero-chip"), { autoAlpha: 0 });
      gsap.set(q(".ed-hero-word .f7m-p"), { y: 260 });
      gsap.set(q(".ed-hero-word"), { autoAlpha: 1 });
      if (nav) gsap.set(nav, { autoAlpha: 0 });
      if (intro) window.addEventListener("f7:land", () => reveal(), { once: true });
      else reveal();

      // Scroll: the photo drifts inside its frame, the wordmark keeps rising, the copy steps back.
      const st = { trigger: root.current, start: "top top", end: "bottom top", scrub: true } as const;
      gsap.to(q(".ed-hero-img"), { yPercent: 8, ease: "none", scrollTrigger: st });
      gsap.to(q(".ed-hero-media"), { y: -60, ease: "none", scrollTrigger: st });
      gsap.to(q(".ed-hero-word"), { yPercent: -38, ease: "none", scrollTrigger: st });
      gsap.to(q(".ed-hero-copy"), { y: -80, autoAlpha: 0, ease: "none", scrollTrigger: { ...st, end: "60% top" } });

      // Desktop only: frame and cards drift with the cursor at different depths; the button pulls toward it.
      const mm = gsap.matchMedia();
      mm.add("(hover: hover) and (pointer: fine) and (min-width: 861px)", () => {
        const sec = root.current!;
        const frame = q(".ed-hero-frame")[0] as HTMLElement;
        const chips = q(".ed-hero-chips")[0] as HTMLElement;
        const btn = q(".ed-hero-copy .ed-btn")[0] as HTMLElement;
        const fx = gsap.quickTo(frame, "x", { duration: 1.2, ease: "power3.out" });
        const fy = gsap.quickTo(frame, "y", { duration: 1.2, ease: "power3.out" });
        const cx = gsap.quickTo(chips, "x", { duration: 1.4, ease: "power3.out" });
        const cy = gsap.quickTo(chips, "y", { duration: 1.4, ease: "power3.out" });
        const bx = gsap.quickTo(btn, "x", { duration: 0.6, ease: "power3.out" });
        const by = gsap.quickTo(btn, "y", { duration: 0.6, ease: "power3.out" });
        const move = (e: PointerEvent) => {
          const r = sec.getBoundingClientRect();
          const nx = (e.clientX - r.left) / r.width - 0.5;
          const ny = (e.clientY - r.top) / r.height - 0.5;
          fx(nx * 14); fy(ny * 10);
          cx(nx * 30); cy(ny * 22);
          const b = btn.getBoundingClientRect();
          const dx = e.clientX - (b.left + b.width / 2);
          const dy = e.clientY - (b.top + b.height / 2);
          if (Math.hypot(dx, dy) < 120) { bx(dx * 0.22); by(dy * 0.3); } else { bx(0); by(0); }
        };
        const leave = () => { fx(0); fy(0); cx(0); cy(0); bx(0); by(0); };
        sec.addEventListener("pointermove", move);
        sec.addEventListener("pointerleave", leave);
        return () => {
          sec.removeEventListener("pointermove", move);
          sec.removeEventListener("pointerleave", leave);
        };
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} id="top" className="ed-hero" aria-label="Fitness 7 Gym Unisex">
      <div className="ed-hero-glow" aria-hidden />

      <div className="ed-hero-word" aria-hidden>
        <F7Mark />
      </div>

      <div className="ed-hero-grid">
        <div className="ed-hero-copy">
          <div className="ed-hero-inner">
            <p className="ed-eyebrow fade">{hero.kicker}</p>
            <h1 className="ed-serif">
              {hero.title.map((l) => (
                <span key={l} className="ed-line-mask"><span>{l}</span>{" "}</span>
              ))}
            </h1>
            <p className="fade">{hero.body}</p>
            <a className="ed-btn light beam fade" href={wa.trial()} target="_blank" rel="noopener noreferrer">
              {hero.cta}
              <span className="ed-btn-dot" style={{ background: "var(--ed-lime)" }}><Arrow /></span>
            </a>
            <div className="ed-hero-meta">
              <span className="stars">★★★★★</span>
              <span>{reviews.rating.toFixed(1)} · {reviews.count} Google reviews</span>
            </div>
          </div>
        </div>

        <div className="ed-hero-media">
          <div className="ed-hero-frame">
            <FxImage className="ed-hero-img" images={[{ src: hero.imageMobile, alt: "A member doing battle-rope waves at Fitness 7" }]} focus={[0.6, 0.2]} startOn="f7:hero" priority />
          </div>
          <div className="ed-hero-chips" aria-hidden>
            <span className="ed-hero-chip c1"><i className="dot" /><b>Coach-led</b><small>Strength block · 6 AM &amp; 6 PM</small></span>
            <span className="ed-hero-chip c2"><b>★ {reviews.rating.toFixed(1)}</b><small>{reviews.count} Google reviews</small></span>
            <span className="ed-hero-chip c3"><b>First session free</b><small>No card, no sign-up</small></span>
            <span className="ed-hero-chip c4"><b>{nextTrek ? `Next trek · ${nextTrek.month.split(" ")[0]}` : "A trek every month"}</b><small>{nextTrek ? `${nextTrek.title} · ${nextTrek.slotsLeft} slots left` : "Members first"}</small></span>
          </div>
        </div>
      </div>
    </section>
  );
}
