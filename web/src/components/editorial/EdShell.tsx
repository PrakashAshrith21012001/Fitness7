"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { plans, wa } from "@f7/content";
import { ED } from "./content";

/**
 * The editorial page's shared state: which plan is open in the quick-view, and
 * the round cursor label. Fixed layers (modal, cursor) render here, outside
 * the smooth-scroll content, so `position: fixed` stays fixed. The plan
 * quick-view goes straight to WhatsApp: no cart step in between.
 */

type Ctx = { openPlan: (id: string) => void };
const EdCtx = createContext<Ctx>({ openPlan: () => {} });
export const useEd = () => useContext(EdCtx);

const PLAN_IMAGE: Record<string, string> = {
  monthly: "/gym/floor-wide.jpg",
  quarterly: "/gym/floor-wide.jpg",
  annual: "/gym/free-weights.jpg",
  "personal-training": `${ED}/coach.jpg`,
};
export const planImage = (id: string) => PLAN_IMAGE[id] ?? "/gym/floor-wide.jpg";

const inr = (n: number) => "₹" + n.toLocaleString("en-IN");

export function Arrow({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" className={className} aria-hidden>
      <path d="M3 8h10M9 4l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Close() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      <path d="M4 4l8 8M12 4l-8 8" strokeLinecap="round" />
    </svg>
  );
}

export function EdShell({ children }: { children: ReactNode }) {
  const [planId, setPlanId] = useState<string | null>(null);
  const cursor = useRef<HTMLDivElement>(null);
  const plan = plans.find((p) => p.id === planId) ?? null;

  const openPlan = useCallback((id: string) => setPlanId(id), []);
  const closeAll = () => setPlanId(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeAll();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Round "View / Read / Drag" cursor over anything marked data-cursor.
  useEffect(() => {
    const el = cursor.current;
    if (!el || window.matchMedia("(hover: none)").matches) return;
    let x = 0, y = 0, cx = 0, cy = 0, raf = 0;
    const move = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      const t = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-cursor]");
      if (t) {
        el.textContent = t.dataset.cursor ?? "";
        el.classList.add("on");
      } else el.classList.remove("on");
    };
    const tick = () => {
      cx += (x - cx) * 0.2;
      cy += (y - cy) * 0.2;
      el.style.translate = `${cx}px ${cy}px`;
      raf = requestAnimationFrame(tick);
    };
    window.addEventListener("pointermove", move, { passive: true });
    raf = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener("pointermove", move);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <EdCtx.Provider value={{ openPlan }}>
      {children}

      <div className={`ed-overlay${plan ? " open" : ""}`} onClick={closeAll} aria-hidden />

      <div className={`ed-modal${plan ? " open" : ""}`} role="dialog" aria-modal="true" aria-label={plan ? `${plan.name} plan` : undefined} aria-hidden={!plan}>
        {plan ? (
          <>
            <div className="ed-modal-media">
              <img src={planImage(plan.id)} alt="" />
            </div>
            <div className="ed-modal-body">
              <button type="button" className="ed-close" onClick={closeAll} aria-label="Close">
                <Close />
              </button>
              <p className="ed-eyebrow ed-muted">{plan.badge ?? "Membership"}</p>
              <h3>{plan.name}</h3>
              <p className="sub">Fitness 7 Gym Unisex · Dharmapuri</p>
              <p>{plan.summary}</p>
              <div className="ed-modal-price">
                <span className="ed-muted" style={{ fontSize: 12 }}>
                  {plan.period}
                  {plan.compareAtINR ? <s style={{ marginLeft: 8 }}>{inr(plan.compareAtINR)}</s> : null}
                </span>
                <b>{inr(plan.priceINR)}</b>
              </div>
              <a className="ed-btn lime ed-full" href={wa.plan(plan)} target="_blank" rel="noopener noreferrer">
                Ask for this plan on WhatsApp
                <span className="ed-btn-dot"><Arrow /></span>
              </a>
              <a className="ed-modal-alt" href={wa.trial()} target="_blank" rel="noopener noreferrer">Or start with a free session first</a>
              <ul style={{ marginTop: 18 }}>
                {plan.features.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
              <p className="ed-muted" style={{ fontSize: 11.5, margin: 0 }}>Pay at the desk or by UPI. Your first session is free, whichever plan you pick.</p>
            </div>
          </>
        ) : null}
      </div>


      <div ref={cursor} className="ed-cursor" aria-hidden />
    </EdCtx.Provider>
  );
}
