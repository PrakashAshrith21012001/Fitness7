"use client";

import { useActionState, useState } from "react";
import { PhoneInput } from "@/components/PhoneInput";
import { checkInAction, rateAction, type State } from "./actions";

export function CheckInForm({ pass, knownName }: { pass: string; knownName: string | null }) {
  const [state, action, busy] = useActionState<State, FormData>(checkInAction, {});
  const [other, setOther] = useState(false);
  const known = knownName && !other;

  if (state.done) return <Done d={state.done} />;
  return (
    <form action={action}>
      <h1 className="mt-2 font-display text-3xl font-bold">{known ? `Hi ${knownName}` : "Check in"}</h1>
      <p className="mt-2 text-muted">{known ? "Tap once and you’re in." : "Enter the mobile number you gave the gym. This phone will remember you next time."}</p>
      <input type="hidden" name="pass" value={pass} />
      {known ? (
        <input type="hidden" name="known" value="1" />
      ) : (
        <>
          <label htmlFor="phone" className="mt-6 block text-sm font-semibold">Mobile number</label>
          <PhoneInput id="phone" name="phone" autoComplete="tel-national" required autoFocus defaultValue={state.phone} placeholder="98765 43210" aria-describedby={state.error ? "err" : undefined} className="mt-2 min-h-[52px] w-full rounded-xl border border-line bg-surface-2 px-4 text-lg outline-none focus:border-green" />
        </>
      )}
      {state.error ? <p id="err" role="alert" className="tone-red mt-3 text-sm font-semibold">{state.error}</p> : null}
      <button type="submit" disabled={busy} className="btn-green mt-6 min-h-[54px] w-full disabled:opacity-60">{busy ? "Checking you in…" : "Check in"}</button>
      {known ? <button type="button" onClick={() => setOther(true)} className="mt-3 min-h-[44px] w-full text-sm font-semibold text-muted underline">Not {knownName}? Use another number</button> : null}
    </form>
  );
}

function Done({ d }: { d: NonNullable<State["done"]> }) {
  const [stars, setStars] = useState(0);
  const [msg, setMsg] = useState("");
  const rate = async (n: number) => {
    const before = stars;
    setStars(n);
    setMsg("Thanks. The coaches will see this.");
    const r = await rateAction(d.ratingKey, n).catch(() => ({ ok: false, error: "Couldn’t save. Check your internet and tap again." }));
    if (!r.ok) setStars(before);
    setMsg(r.ok ? "Thanks. The coaches will see this." : r.error ?? "Couldn’t save your rating.");
  };
  return (
    <div role="status">
      <svg viewBox="0 0 48 48" className="mt-4 size-14 text-green" aria-hidden><circle cx="24" cy="24" r="24" fill="currentColor" /><path d="M14 25l7 7 13-15" fill="none" stroke="var(--p-on-accent)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /></svg>
      <h1 className="mt-4 font-display text-3xl font-bold">{d.already ? `You’re already in, ${d.name}` : `You’re in, ${d.name}`}</h1>
      <p className="mt-2 text-muted">Visit {d.visits} this month. {d.todayCount === 1 ? "You’re the first one in today." : `${d.todayCount} members have trained today.`}</p>
      <fieldset className="mt-7 border-t border-line pt-5">
        <legend className="sr-only">Rate your session</legend>
        <p className="font-semibold">When you finish, how was the session?</p>
        <div className="mt-2 flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" onClick={() => rate(n)} aria-label={`${n} star${n > 1 ? "s" : ""}`} aria-pressed={stars === n} className="grid size-12 place-items-center">
              <svg viewBox="0 0 24 24" className="size-8" fill={n <= stars ? "var(--p-gold)" : "none"} stroke={n <= stars ? "var(--p-gold)" : "var(--p-muted)"} strokeWidth="1.6" strokeLinejoin="round"><path d="M12 3l2.7 5.8 6.3.8-4.7 4.3 1.3 6.2L12 17l-5.6 3.1 1.3-6.2L3 9.6l6.3-.8z" /></svg>
            </button>
          ))}
        </div>
        {msg ? <p className="mt-2 text-sm text-muted">{msg}</p> : null}
      </fieldset>
    </div>
  );
}
