"use client";

import { useEffect, useRef } from "react";
import { gsap, prefersReducedMotion } from "@/lib/gsap";

/**
 * A number whose digits spin into place like a counter, once, when it comes
 * into view. The page itself always holds the real number as plain text.
 */
export function Roll({ value }: { value: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    let tl: gsap.core.Timeline | null = null;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const show = document.createElement("span");
      show.className = "ed-roll-reels";
      show.setAttribute("aria-hidden", "true");
      tl = gsap.timeline({ onComplete: () => { show.remove(); el.classList.remove("rolling"); } });
      [...value].forEach((ch, k) => {
        const cell = document.createElement("span");
        if (!/\d/.test(ch)) cell.textContent = ch;
        else {
          cell.className = "reel";
          const strip = document.createElement("span");
          const d = Number(ch), turns = 10 + d;
          for (let n = 0; n <= turns; n++) {
            const i = document.createElement("i");
            i.textContent = String(n % 10);
            strip.appendChild(i);
          }
          const hold = document.createElement("b"); // keeps the exact width of the final digit
          hold.textContent = ch;
          cell.append(hold, strip);
          tl!.fromTo(strip, { yPercent: 0, filter: "blur(3px)" }, { yPercent: (-100 * turns) / (turns + 1), filter: "blur(0px)", duration: 1.3 + k * 0.14, ease: "expo.out" }, 0);
        }
        show.appendChild(cell);
      });
      el.appendChild(show);
      el.classList.add("rolling");
    }, { threshold: 0.6 });
    io.observe(el);
    return () => {
      io.disconnect();
      tl?.kill();
      el.querySelector(".ed-roll-reels")?.remove();
      el.classList.remove("rolling");
    };
  }, [value]);
  return <span ref={ref} className="ed-roll"><span>{value}</span></span>;
}
