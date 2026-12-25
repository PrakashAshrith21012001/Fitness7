"use client";

import { useState } from "react";
import { plans } from "@f7/content";
import { bookable } from "./content";
import { Heart, PhotoGroup, PopNumber, Switch, TwoLine } from "./craft";
import { useEd } from "./EdShell";
import { Roll } from "./Roll";

const inr = (n: number) => "₹" + n.toLocaleString("en-IN");

/** How many months each longer plan covers, for the "price per month" view. */
const MONTHS: Record<string, number> = { quarterly: 3, annual: 12 };

/** Plans as an editorial list. Each row opens the quick-view, like the reference's product modal. */
export function EdPlans() {
  const { openPlan, selection, save } = useEd();
  // null until the switch is touched, so the first view keeps its counter roll
  const [monthly, setMonthly] = useState<boolean | null>(null);
  const price = (n: number, id: string) => inr(monthly ? Math.round(n / (MONTHS[id] ?? 1)) : n);
  return (
    <section id="plans" className="ed-plans" aria-label="Membership plans">
      <div className="ed-plans-head">
        <div>
          <p className="ed-eyebrow ed-muted">Membership</p>
          <TwoLine a="Choose your" b="pace." />
        </div>
        <div>
          <p>Every plan includes the full floor, all group classes and a free first session. Pay at the desk or by UPI.</p>
          <PhotoGroup items={bookable.map((b) => ({ id: b.id, label: b.name, image: b.image }))} more="All in every plan" />
          <a className="ed-plans-more" href="/programmes">See all programmes</a>
        </div>
      </div>
      <div className="ed-plans-tools">
        <Switch on={!!monthly} onChange={setMonthly} label="Show price per month" />
      </div>
      <div role="list">
        {plans.map((p, k) => (
          <div
            key={p.id}
            role="listitem"
            className="ed-plan"
            data-cursor="Open"
            tabIndex={0}
            onClick={() => openPlan(p.id)}
            onKeyDown={(e) => e.target === e.currentTarget && (e.key === "Enter" || e.key === " ") && (e.preventDefault(), openPlan(p.id))}
            aria-label={`${p.name}, ${inr(p.priceINR)} ${p.period}`}
          >
            <span className="n">0{k + 1}</span>
            <span className="name">{p.name}{p.badge ? <em>{p.badge}</em> : null}<Heart on={selection?.id === p.id} label={selection?.id === p.id ? `Remove ${p.name} from your selection` : `Save ${p.name} to your selection`} onToggle={() => save(selection?.id === p.id ? null : p.id)} /></span>
            <span className="sum">{p.summary}</span>
            <span className="price">
              {p.compareAtINR ? <s>{price(p.compareAtINR, p.id)}</s> : null}
              {monthly === null ? <Roll value={inr(p.priceINR)} /> : <PopNumber value={price(p.priceINR, p.id)} />}
              <small>{monthly && MONTHS[p.id] ? `a month · ${inr(p.priceINR)} paid ${p.period}` : p.period}</small>
            </span>
            <span className="go" aria-hidden>
              <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M3 8h10M9 4l4 4-4 4" /></svg>
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
