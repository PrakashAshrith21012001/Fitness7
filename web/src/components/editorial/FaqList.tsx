"use client";

import { useState } from "react";

/** One answer open at a time. Opening one folds the last one away, so the page never grows long. */
export function FaqList({ items }: { items: { q: string; a: string }[] }) {
  const [open, setOpen] = useState(0);
  return (
    <div className="ed-faq-list">
      {items.map((f, k) => (
        <div key={f.q} className={`ed-faq-item${k === open ? " open" : ""}`}>
          <h3>
            <button type="button" id={`faq-q-${k}`} aria-expanded={k === open} aria-controls={`faq-a-${k}`} onClick={() => setOpen(k === open ? -1 : k)}>
              <span>{f.q}</span>
              <i aria-hidden />
            </button>
          </h3>
          <div className="a" id={`faq-a-${k}`} role="region" aria-labelledby={`faq-q-${k}`}><p>{f.a}</p></div>
        </div>
      ))}
    </div>
  );
}
