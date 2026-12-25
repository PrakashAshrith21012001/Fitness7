"use client";

import { useEffect, useRef } from "react";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { F7Mark } from "./F7Mark";

/**
 * The footer wordmark warms up like metal under the cursor: lime at the edge,
 * white-hot in the middle, cooling slowly behind you. On phones the heat
 * travels across the letters as you scroll to the end of the page.
 */
export function HeatMark() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current!;
    if (prefersReducedMotion()) return;
    const grad = el.querySelector("radialGradient")!;
    const pos = { x: 200, y: 120, r: 0 };
    const paint = () => {
      grad.setAttribute("cx", String(pos.x));
      grad.setAttribute("cy", String(pos.y));
      grad.setAttribute("r", String(Math.max(0.01, pos.r)));
    };
    const x = gsap.quickTo(pos, "x", { duration: 0.7, ease: "power3.out", onUpdate: paint });
    const y = gsap.quickTo(pos, "y", { duration: 0.7, ease: "power3.out", onUpdate: paint });
    const r = gsap.quickTo(pos, "r", { duration: 1.1, ease: "power2.out", onUpdate: paint });
    if (window.matchMedia("(hover: none)").matches) {
      const tw = gsap.fromTo(pos, { x: 0, r: 260 }, { x: 1140, r: 260, ease: "none", onUpdate: paint, scrollTrigger: { trigger: el, start: "top 95%", end: "bottom bottom", scrub: 1 } });
      return () => { tw.scrollTrigger?.kill(); tw.kill(); };
    }
    const move = (e: PointerEvent) => {
      const b = el.getBoundingClientRect();
      x(6 + ((e.clientX - b.left) / b.width) * 1132);
      y(8 + ((e.clientY - b.top) / b.height) * 214);
      r(300);
    };
    const leave = () => r(0);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    };
  }, []);
  return (
    <div ref={root} className="ed-foot-word">
      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden>
        <defs>
          <radialGradient id="f7-heat" gradientUnits="userSpaceOnUse" cx="200" cy="120" r="0.01">
            <stop offset="0" stopColor="#fbffe9" />
            <stop offset=".22" stopColor="#e6ff8a" />
            <stop offset=".5" stopColor="#a5dc3f" />
            <stop offset=".78" stopColor="#5f8f1e" stopOpacity=".75" />
            <stop offset="1" stopColor="#3d5c14" stopOpacity="0" />
          </radialGradient>
        </defs>
      </svg>
      <F7Mark />
      <F7Mark className="heat" />
    </div>
  );
}
