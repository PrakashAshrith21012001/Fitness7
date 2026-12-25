"use client";

import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";

/**
 * One small status toast for the whole page (Visibility of System Status).
 * Anything can call `toast("Opening WhatsApp…")`; it shows for ~2.5 s,
 * is announced to screen readers, and never blocks the page.
 */
export function toast(message: string) {
  window.dispatchEvent(new CustomEvent("f7-toast", { detail: message }));
}

export function Toaster() {
  const [msg, setMsg] = useState("");
  const [on, setOn] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => {
    const show = (e: Event) => {
      setMsg((e as CustomEvent<string>).detail);
      setOn(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setOn(false), 2600);
    };
    window.addEventListener("f7-toast", show);
    return () => window.removeEventListener("f7-toast", show);
  }, []);
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-[96px] z-[95] flex justify-center px-4 sm:bottom-8">
      <div
        className={`cr-toast flex max-w-[92vw] items-center gap-2 rounded-full bg-[#141614] px-5 py-3 text-sm font-semibold text-[#f3f4ef] shadow-2xl ${on ? "on" : ""}`}
      >
        <Check className="size-4 text-[#a5dc3f]" strokeWidth={2.6} />
        {msg}
      </div>
    </div>
  );
}
