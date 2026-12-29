"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { plans, wa, waLink, type Plan } from "@f7/content";
import { toast } from "@/components/site/Toaster";
import { BookSheet } from "./BookSheet";
import { ED } from "./content";
import { BookLink, HoldButton, PopNumber, Tilt } from "./craft";
import { F7Mark } from "./F7Mark";

/**
 * The editorial page's shared state: which plan is open in the quick-view,
 * what is in "Your selection" (the reference's bag, here the plan someone is
 * leaning towards) and the round cursor label. Fixed layers (modal, drawer,
 * cursor) render here, outside the smooth-scroll content, so `position:
 * fixed` stays fixed.
 */

type Ctx = {
  openPlan: (id: string) => void;
  openDrawer: () => void;
  selection: Plan | null;
  /** Save a plan, or pass null to clear it. */
  save: (id: string | null) => void;
};
const EdCtx = createContext<Ctx>({ openPlan: () => {}, openDrawer: () => {}, selection: null, save: () => {} });
export const useEd = () => useContext(EdCtx);

const PLAN_IMAGE: Record<string, string> = {
  monthly: `${ED}/story-floor.webp`,
  quarterly: `${ED}/program-strength.webp`,
  annual: `${ED}/story-trek.webp`,
  "personal-training": `${ED}/story-coach.webp`,
};
export const planImage = (id: string) => PLAN_IMAGE[id] ?? `${ED}/program-strength.webp`;

const inr = (n: number) => "₹" + n.toLocaleString("en-IN");

export function Arrow({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" className={className} aria-hidden>
      <path className="stem" pathLength={1} d="M13 8H3" strokeLinecap="round" />
      <path d="M9 4l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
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
  const [drawer, setDrawer] = useState(false);
  const [selection, setSelection] = useState<Plan | null>(null);
  const cursor = useRef<HTMLDivElement>(null);
  const plan = plans.find((p) => p.id === planId) ?? null;

  const openPlan = useCallback((id: string) => setPlanId(id), []);
  const openDrawer = useCallback(() => setDrawer(true), []);
  const closeAll = () => {
    setPlanId(null);
    setDrawer(false);
  };

  useEffect(() => {
    try {
      const saved = localStorage.getItem("f7-selection");
      if (saved) setSelection(plans.find((p) => p.id === saved) ?? null);
    } catch {}
  }, []);
  useEffect(() => {
    try {
      if (selection) localStorage.setItem("f7-selection", selection.id);
      else localStorage.removeItem("f7-selection");
    } catch {}
  }, [selection]);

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
      if (t?.dataset.cursor) {
        el.textContent = t.dataset.cursor;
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

  const save = useCallback((id: string | null) => {
    const p = plans.find((x) => x.id === id) ?? null;
    setSelection(p);
    toast(p ? `${p.name} saved to your selection` : "Selection cleared");
  }, []);
  const choose = (p: Plan) => {
    setSelection(p);
    setPlanId(null);
    setDrawer(true);
  };

  return (
    <EdCtx.Provider value={{ openPlan, openDrawer, selection, save }}>
      {children}

      <div className={`ed-overlay${plan || drawer ? " open" : ""}`} onClick={closeAll} aria-hidden />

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
                <b><PopNumber value={inr(plan.priceINR)} /></b>
              </div>
              <button type="button" className="ed-btn solid ed-full" onClick={() => choose(plan)}>
                Add to my selection
                <span className="ed-btn-dot"><Arrow /></span>
              </button>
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

      <aside className={`ed-drawer${drawer ? " open" : ""}`} aria-hidden={!drawer} aria-label="Your selection">
        <button type="button" className="ed-close" onClick={closeAll} aria-label="Close">
          <Close />
        </button>
        <p className="ed-eyebrow ed-muted">Fitness 7</p>
        <h3>Your selection</h3>
        {selection ? (
          <div style={{ display: "grid", gap: 14 }}>
            <Tilt>
              <div className="cr-pass cr-organic">
                <F7Mark />
                <div className="row">
                  <span><small>Your pick</small><b>{selection.name}</b></span>
                  <span style={{ textAlign: "right" }}><span className="amt"><PopNumber value={inr(selection.priceINR)} /></span><br /><small>{selection.period}</small></span>
                </div>
              </div>
            </Tilt>
            <HoldButton label="Hold to remove" holding="Keep holding…" onDone={() => save(null)} />
          </div>
        ) : (
          <p className="empty">Nothing here yet. Open a plan and add it to keep it in mind.</p>
        )}
        <div className="ed-drawer-foot">
          <p>Send your choice to the desk on WhatsApp. We reply within the hour, and your first session is on us.</p>
          {selection ? (
            <a className="ed-btn solid ed-full" href={wa.plan(selection)} target="_blank" rel="noopener noreferrer">
              Send on WhatsApp
              <span className="ed-btn-dot"><Arrow /></span>
            </a>
          ) : (
            <BookLink className="ed-btn solid ed-full" onClick={closeAll}>
              Book a free session
              <span className="ed-btn-dot"><Arrow /></span>
            </BookLink>
          )}
          <a className="ed-btn ed-full" href={waLink("Hi Fitness 7! I have a question about the plans.")} target="_blank" rel="noopener noreferrer">
            Ask a question
            <span className="ed-btn-dot"><Arrow /></span>
          </a>
        </div>
      </aside>

      <BookSheet />

      <div ref={cursor} className="ed-cursor" aria-hidden />
    </EdCtx.Provider>
  );
}
