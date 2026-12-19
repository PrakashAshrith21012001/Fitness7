"use client";

import { useRef } from "react";
import { gsap, prefersReducedMotion, useGSAP } from "@/lib/gsap";

/** An image that drifts slower than the page inside its frame. */
export function ParallaxImg({ src, alt = "", amount = 12, className }: { src: string; alt?: string; amount?: number; className?: string }) {
  const ref = useRef<HTMLImageElement>(null);
  useGSAP(() => {
    if (prefersReducedMotion() || !ref.current) return;
    const frame = ref.current.parentElement;
    gsap.fromTo(ref.current, { yPercent: -amount / 2 }, { yPercent: amount / 2, ease: "none", scrollTrigger: { trigger: frame, start: "top bottom", end: "bottom top", scrub: true } });
  });
  return <img ref={ref} src={src} alt={alt} className={className} loading="lazy" />;
}
