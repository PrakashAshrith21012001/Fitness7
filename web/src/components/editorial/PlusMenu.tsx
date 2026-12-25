"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { BotMessageSquare, MessageCircle, Phone } from "lucide-react";
import { telLink, wa } from "@f7/content";

/**
 * One round "+" for getting in touch. It opens into three: the assistant,
 * WhatsApp and a call. The drops pull away from the button like liquid.
 */
export function PlusMenu() {
  const [open, setOpen] = useState(false);
  const [chat, setChat] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const state = (e: Event) => setChat((e as CustomEvent<boolean>).detail);
    const down = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("f7:chat-state", state);
    window.addEventListener("pointerdown", down);
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("f7:chat-state", state);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("keydown", key);
    };
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("f7-plus", open);
    return () => document.documentElement.classList.remove("f7-plus");
  }, [open]);
  const t = open ? 0 : -1;
  const v = (i: number) => ({ "--i": i }) as CSSProperties;
  return (
    <div ref={root} className={`cr-plus${open ? " open" : ""}${chat ? " gone" : ""}`}>
      <svg width="0" height="0" aria-hidden style={{ position: "absolute" }}>
        <filter id="f7-goo" x="-60%" y="-60%" width="220%" height="220%" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceGraphic" stdDeviation="8" result="b" />
          <feColorMatrix in="b" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9" result="g" />
          <feComposite in="SourceGraphic" in2="g" operator="atop" />
        </filter>
      </svg>
      <div className="goo" aria-hidden><i style={v(1)} /><i style={v(2)} /><i style={v(3)} /><i className="main" /></div>
      <div className="acts" id="f7-plus-acts" aria-hidden={!open}>
        <button type="button" tabIndex={t} style={v(1)} onClick={() => { setOpen(false); window.dispatchEvent(new Event("f7:chat")); }}><span>Ask our assistant</span><BotMessageSquare size={21} /></button>
        <a tabIndex={t} style={v(2)} href={wa.general()} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)}><span>WhatsApp</span><MessageCircle size={21} /></a>
        <a tabIndex={t} style={v(3)} href={telLink()} onClick={() => setOpen(false)}><span>Call the desk</span><Phone size={20} /></a>
      </div>
      <button type="button" className="plus" aria-expanded={open} aria-controls="f7-plus-acts" aria-label={open ? "Close contact options" : "Contact Fitness 7"} onClick={() => setOpen((o) => !o)}>
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><path d="M12 5v14M5 12h14" /></svg>
      </button>
    </div>
  );
}
