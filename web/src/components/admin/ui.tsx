import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { SubmitButton } from "./SubmitButton";

/** Small, boring building blocks for /admin — same tokens as the site, nothing new. */

export function Card({ children, className, title, action }: { children: ReactNode; className?: string; title?: string; action?: ReactNode }) {
  return (
    <section className={cn("rounded-2xl border border-line bg-surface p-5", className)}>
      {title || action ? (
        <div className="mb-3 flex items-center justify-between gap-3">
          {title ? <h2 className="font-display text-lg font-bold">{title}</h2> : <span />}
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="text-muted text-sm">{children}</p>;
}

export function Label({ children, htmlFor }: { children: ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="block text-xs tracking-[0.14em] uppercase text-muted">
      {children}
    </label>
  );
}

export const inputCls = "mt-1.5 w-full rounded-xl border border-line bg-surface-2 px-3.5 py-2.5 text-white outline-none focus:border-green min-h-[44px]";

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <div>
      <Label>{label}</Label>
      {children}
      {hint ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}
    </div>
  );
}

export function Button({ children, variant = "green", className, confirm, ...rest }: { children: ReactNode; variant?: "green" | "outline" | "danger" | "ghost"; className?: string; confirm?: string } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const base = "inline-flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-full px-5 font-bold transition-colors disabled:opacity-50";
  const v = {
    green: "btn-green text-on-accent",
    outline: "border border-line text-white hover:border-lime/50",
    danger: "border border-red-400/40 tone-red hover:bg-red-400/10",
    ghost: "text-lime hover:underline",
  }[variant];
  if (rest.type === "submit") return <SubmitButton {...rest} confirm={confirm} className={cn(base, v, className)}>{children}</SubmitButton>;
  return (
    <button className={cn(base, v, className)} {...rest}>
      {children}
    </button>
  );
}

export function Badge({ children, tone = "muted" }: { children: ReactNode; tone?: "lime" | "amber" | "red" | "muted" }) {
  const t = {
    lime: "text-lime border-lime/30",
    amber: "tone-amber border-amber-300/30",
    red: "tone-red border-red-400/30",
    muted: "text-muted border-line",
  }[tone];
  return <span className={cn("inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.12em]", t)}>{children}</span>;
}

export function Stat({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className="rounded-xl bg-surface-2 p-4">
      <p className="text-xs uppercase tracking-[0.12em] text-muted">{label}</p>
      <p className="font-display text-3xl font-bold mt-1">{value}</p>
      {sub ? <p className="text-xs text-muted mt-0.5">{sub}</p> : null}
    </div>
  );
}

export function Flash({ ok, error }: { ok?: string; error?: string }) {
  if (!ok && !error) return null;
  return (
    <p key={error ?? ok} role={error ? "alert" : "status"} className={cn("f7-flash flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-semibold", error ? "border-red-400/40 tone-red" : "border-lime/40 text-lime")}>
      <svg viewBox="0 0 20 20" className="f7-draw size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path pathLength={1} d={error ? "M10 4.5v7M10 15.2v.1" : "M4.5 10.5l3.6 3.6 7.4-8"} /></svg>
      <span>{error ?? ok}</span>
    </p>
  );
}
