"use client";

import { useState } from "react";

export type Bar = { label: string; full: string; value: number };

/** One-series column chart: hover or tab to a bar for its number, and the same data as a table underneath. */
export function Columns({ bars, money, name }: { bars: Bar[]; money?: boolean; name: string }) {
  const [on, setOn] = useState<number | null>(null);
  const fmt = (n: number) => (money ? "₹" + Math.round(n).toLocaleString("en-IN") : n.toLocaleString("en-IN"));
  const top = Math.max(...bars.map((b) => b.value), 1);
  const every = Math.max(1, Math.ceil(bars.length / 7));
  const best = bars.findIndex((b) => b.value === top);
  const shown = on ?? best;
  if (!bars.some((b) => b.value > 0)) return <p className="text-sm text-muted">Nothing recorded in these dates.</p>;
  return (
    <figure>
      <p className="h-6 text-sm" aria-live="polite">{shown >= 0 ? <><b className="tabular-nums">{fmt(bars[shown].value)}</b> <span className="text-muted">{bars[shown].full}{on === null ? ", the highest" : ""}</span></> : null}</p>
      <div className="mt-2 flex h-40 items-stretch gap-[2px] border-b border-line" onMouseLeave={() => setOn(null)}>
        {bars.map((b, i) => (
          <button key={i} type="button" onMouseEnter={() => setOn(i)} onFocus={() => setOn(i)} onBlur={() => setOn(null)} aria-label={`${b.full}: ${fmt(b.value)}`} className="group flex min-w-0 flex-1 items-end justify-center">
            <span className="block w-full max-w-[24px] rounded-t-[4px] transition-opacity" style={{ height: b.value ? `max(3px, ${(b.value / top) * 100}%)` : 0, background: "var(--p-accent)", opacity: on === null || on === i ? 1 : 0.45 }} />
          </button>
        ))}
      </div>
      <div className="mt-1.5 flex gap-[2px] text-xs text-muted" aria-hidden>
        {bars.map((b, i) => <span key={i} className="min-w-0 flex-1 overflow-visible whitespace-nowrap">{i % every === 0 ? b.label : ""}</span>)}
      </div>
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-muted underline">Show as a table</summary>
        <table className="mt-2 w-full"><caption className="sr-only">{name}</caption><tbody className="divide-y divide-line">{bars.filter((b) => b.value).map((b) => <tr key={b.full}><td className="py-1.5">{b.full}</td><td className="py-1.5 text-right tabular-nums">{fmt(b.value)}</td></tr>)}</tbody></table>
      </details>
    </figure>
  );
}
