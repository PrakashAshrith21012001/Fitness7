"use client";

import { plans, wa } from "@f7/content";
import { Arrow, useEd } from "./EdShell";

const inr = (n: number) => "₹" + n.toLocaleString("en-IN");

/** Plans as an editorial list. Each row opens the quick-view, like the reference's product modal. */
export function EdPlans() {
  const { openPlan } = useEd();
  return (
    <section id="plans" className="ed-plans" aria-label="Membership plans">
      <div className="ed-plans-head">
        <div>
          <p className="ed-eyebrow ed-muted">Membership</p>
          <h2 className="ed-serif">Choose your<br />pace.</h2>
        </div>
        <p>Try a session free before you pay anything. Then pick a plan at the desk, by cash or UPI.</p>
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
            onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), openPlan(p.id))}
            aria-label={`${p.name}, ${inr(p.priceINR)} ${p.period}`}
          >
            <span className="n">0{k + 1}</span>
            <span className="name">{p.name}{p.badge ? <em>{p.badge}</em> : null}</span>
            <span className="sum">{p.summary}</span>
            <span className="price">
              {p.compareAtINR ? <s>{inr(p.compareAtINR)}</s> : null}
              {inr(p.priceINR)}
              <small>{p.period}</small>
            </span>
            <span className="go" aria-hidden>
              <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M3 8h10M9 4l4 4-4 4" /></svg>
            </span>
          </div>
        ))}
      </div>
      <div className="ed-plans-foot">
        <ul aria-label="Included with every plan">
          {["Free first session", "Full floor and all group classes", "Lockers and showers", "The Fitness 7 app"].map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
        <a className="ed-btn lime" href={wa.trial()} target="_blank" rel="noopener noreferrer" data-cursor="Book">
          Not sure yet? Try a free session
          <span className="ed-btn-dot"><Arrow /></span>
        </a>
      </div>
    </section>
  );
}
