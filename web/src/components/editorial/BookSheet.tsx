"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { contact, hours, wa, waLink } from "@f7/content";
import { gsap, prefersReducedMotion, ScrollSmoother } from "@/lib/gsap";
import { bookable, type Bookable } from "./content";
import { buzz, Check, confetti, SlideToConfirm, TextSwap } from "./craft";
import { Arrow } from "./EdShell";

type Rect = { l: number; t: number; r: number; b: number };
type Day = { key: string; name: string; num: number; month: string; dow: number; long: string; today: boolean };

/** The next seven days on the gym's own clock (India), whatever the visitor's phone says. */
function week(): { days: Day[]; now: number } {
  const ist = new Date(Date.now() + 330 * 60000);
  const f = (d: Date, o: Intl.DateTimeFormatOptions) => d.toLocaleDateString("en-IN", { ...o, timeZone: "UTC" });
  return {
    now: ist.getUTCHours() * 60 + ist.getUTCMinutes(),
    days: Array.from({ length: 7 }, (_, k) => {
      const d = new Date(ist.getTime() + k * 86400000);
      return { key: d.toISOString().slice(0, 10), name: k === 0 ? "Today" : f(d, { weekday: "short" }), num: d.getUTCDate(), month: f(d, { month: "short" }), dow: d.getUTCDay(), long: f(d, { weekday: "long", day: "numeric", month: "long" }), today: k === 0 };
    }),
  };
}
const mins = (t: string) => {
  const [, h, m, p] = /^(\d+):(\d+) (AM|PM)$/.exec(t)!;
  return ((+h % 12) + (p === "PM" ? 12 : 0)) * 60 + +m;
};

/**
 * Booking a free session without leaving the page. The screen grows out of the
 * button that was pressed; pick what to try, a day, a time and a name, slide to
 * confirm, and WhatsApp opens with the message written. The desk confirms by
 * hand, so nothing here ever claims a slot is booked. One link at the top skips
 * all of it for people who just want to chat.
 */
export function BookSheet() {
  const root = useRef<HTMLDivElement>(null);
  const doneBtn = useRef<HTMLAnchorElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const from = useRef<{ rect: Rect | null; el: HTMLElement | null }>({ rect: null, el: null });
  const [open, setOpen] = useState(false);
  const [cal, setCal] = useState<{ days: Day[]; now: number }>({ days: [], now: 0 });
  const [prog, setProg] = useState<Bookable>(bookable[0]);
  const [day, setDay] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [ghost, setGhost] = useState<string | null>(null);
  const [trek, setTrek] = useState(false);
  const [err, setErr] = useState(0);
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [opened, setOpened] = useState(false);

  const times = useCallback((p: Bookable, d: Day | undefined, now: number) => (d ? p.slots.filter((s) => s.days.includes(d.dow)).flatMap((s) => s.times).filter((t) => !d.today || mins(t) > now + 20) : []), []);
  const theDay = cal.days.find((d) => d.key === day);
  const slots = times(prog, theDay, cal.now);
  const message = `Hi Fitness 7! I'd like to book my free session.\n\nName: ${name.trim()}\nSession: ${prog.name}\nWhen: ${theDay?.long ?? ""}, ${time ?? ""}${trek ? "\nPlease also tell me about the next trek." : ""}`;

  const choose = useCallback((p: Bookable, c: { days: Day[]; now: number }, keep?: string | null) => {
    const has = (d: Day) => times(p, d, c.now).length > 0;
    const kept = c.days.find((d) => d.key === keep && has(d));
    setProg(p);
    setDay((kept ?? c.days.find(has))?.key ?? null);
    setTime(null);
  }, [times]);

  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent<{ rect: Rect | null; programme?: string; from: HTMLElement | null }>).detail;
      from.current = { rect: d.rect, el: d.from };
      const c = week();
      setCal(c);
      choose(bookable.find((b) => b.id === d.programme) ?? bookable[0], c);
      setState("idle");
      setErr(0);
      setOpened(false);
      setOpen(true);
    };
    window.addEventListener("f7:book", on);
    return () => window.removeEventListener("f7:book", on);
  }, [choose]);

  const inset = () => {
    const r = from.current.rect ?? { l: window.innerWidth / 2 - 60, t: window.innerHeight - 60, r: window.innerWidth / 2 + 60, b: window.innerHeight - 10 };
    const c = (n: number, m: number) => Math.max(0, Math.min(m, n));
    return `inset(${c(r.t, window.innerHeight - 20)}px ${c(window.innerWidth - r.r, window.innerWidth - 20)}px ${c(window.innerHeight - r.b, window.innerHeight - 20)}px ${c(r.l, window.innerWidth - 20)}px round 40px)`;
  };

  const close = useCallback(() => {
    const el = root.current;
    if (!el) return;
    const end = () => {
      setOpen(false);
      from.current.el?.focus?.({ preventScroll: true });
    };
    if (prefersReducedMotion()) return end();
    gsap.to(el.querySelectorAll(".bk-in"), { autoAlpha: 0, duration: 0.15 });
    gsap.to(el, { clipPath: inset(), duration: 0.45, ease: "power3.inOut", onComplete: end });
  }, []);

  // Grow from the button, hold the page still behind, keep Tab inside.
  useEffect(() => {
    if (!open) return;
    const el = root.current!;
    const sm = ScrollSmoother.get();
    sm?.paused(true);
    const over = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    document.documentElement.classList.add("f7-booking");
    if (prefersReducedMotion()) gsap.set(el, { clipPath: "none" });
    else {
      gsap.fromTo(el, { clipPath: inset() }, { clipPath: "inset(0px 0px 0px 0px round 0px)", duration: 0.85, ease: "expo.inOut", onComplete: () => { gsap.set(el, { clipPath: "none" }); } });
      gsap.fromTo(el.querySelectorAll(".bk-in"), { autoAlpha: 0, y: 26, filter: "blur(8px)" }, { autoAlpha: 1, y: 0, filter: "blur(0px)", duration: 0.8, stagger: 0.06, delay: 0.4, ease: "expo.out", clearProps: "filter,transform" });
    }
    const t = window.setTimeout(() => el.querySelector<HTMLElement>(".bk-close")?.focus({ preventScroll: true }), 60);
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key !== "Tab") return;
      const f = [...el.querySelectorAll<HTMLElement>("button:not([disabled]), a[href], input")].filter((x) => x.offsetParent !== null);
      const i = f.indexOf(document.activeElement as HTMLElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1]?.focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0]?.focus(); }
    };
    window.addEventListener("keydown", key);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("keydown", key);
      document.documentElement.style.overflow = over;
      document.documentElement.classList.remove("f7-booking");
      sm?.paused(false);
    };
  }, [open, close]);

  useEffect(() => {
    if (state !== "busy") return;
    const t = window.setTimeout(() => {
      // Some browsers block a window opened after a pause; then the button below does it.
      const w = window.open(waLink(message), "_blank");
      if (w) w.opener = null;
      setOpened(!!w);
      setState("done");
      buzz([12, 50, 20]);
    }, 950);
    return () => window.clearTimeout(t);
  }, [state, message]);
  useEffect(() => {
    if (state === "done" && doneBtn.current) {
      const b = doneBtn.current;
      const t = window.setTimeout(() => { confetti(b); b.focus({ preventScroll: true }); }, 380);
      return () => window.clearTimeout(t);
    }
  }, [state]);

  const confirm = () => {
    if (name.trim().length < 2) {
      setErr(1);
      // three shakes, the last one smaller
      if (!prefersReducedMotion()) box.current?.animate([0, -10, 9, -6, 3, -1, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 480, easing: "ease-in-out" });
      buzz([14, 40, 14]);
      field.current?.focus();
      return false;
    }
    setState("busy");
    return true;
  };
  const clear = () => {
    setGhost(name);
    setName("");
    setErr(0);
    field.current?.focus();
    window.setTimeout(() => setGhost(null), 520);
  };

  if (!open) return null;
  const sunday = hours.find((h) => h.day === "Sunday");
  return (
    <div ref={root} className="bksheet" role="dialog" aria-modal="true" aria-label="Book a free session">
      <button type="button" className="bk-close" onClick={close} aria-label="Close">
        <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden><path d="M3.500 3.500l9 9M12.500 3.500l-9 9" /></svg>
      </button>

      <aside className="bk-side">
        {bookable.map((b) => <img key={b.id} src={b.image} alt="" className={b.id === prog.id ? "on" : ""} />)}
        <div className="bk-side-copy bk-in">
          <p className="ed-eyebrow">Your free session</p>
          <h2 className="ed-serif"><TextSwap text={prog.name} /></h2>
          <p><TextSwap text={prog.line} /></p>
        </div>
      </aside>

      <div className="bk-main">
        {state === "done" ? (
          <div className="bk-done">
            <span className="tick"><Check /></span>
            <h3 className="ed-serif">Your message is ready.</h3>
            <p>{opened ? "WhatsApp is open in a new tab. Press send there" : "Open WhatsApp and press send"}, and the desk will confirm your slot.</p>
            <dl>
              <div><dt>Session</dt><dd>{prog.name}</dd></div>
              <div><dt>When</dt><dd>{theDay?.long}, {time}</dd></div>
              <div><dt>Where</dt><dd>{contact.address.line1 ? `${contact.address.line1}, ` : ""}{contact.address.city}</dd></div>
            </dl>
            <a ref={doneBtn} className="ed-btn solid" href={waLink(message)} target="_blank" rel="noopener noreferrer">
              {opened ? "Open WhatsApp again" : "Open WhatsApp"}
              <span className="ed-btn-dot"><Arrow /></span>
            </a>
            <button type="button" className="bk-text" onClick={close}>Back to the site</button>
          </div>
        ) : (
          <form className="bk-form" onSubmit={(e) => e.preventDefault()}>
            <p className="bk-skip bk-in">In a hurry? <a href={wa.trial()} target="_blank" rel="noopener noreferrer">Just message us on WhatsApp</a></p>
            <fieldset className="bk-in">
              <legend>What would you like to try?</legend>
              <div className="bk-chips">
                {bookable.map((b) => <button key={b.id} type="button" aria-pressed={b.id === prog.id} onClick={() => { buzz(6); choose(b, cal, day); }}>{b.name}</button>)}
              </div>
            </fieldset>
            <fieldset className="bk-in">
              <legend>Which day?</legend>
              <div className="bk-days">
                {cal.days.map((d) => {
                  const none = times(prog, d, cal.now).length === 0;
                  return (
                    <button key={d.key} type="button" disabled={none} aria-pressed={d.key === day} aria-label={`${d.long}${none ? ", no session" : ""}`} onClick={() => { buzz(6); setDay(d.key); setTime(null); }}>
                      <small>{d.name}</small><b>{d.num}</b><small>{d.month}</small>
                    </button>
                  );
                })}
              </div>
            </fieldset>
            <fieldset className="bk-in">
              <legend>What time?</legend>
              <div className="bk-chips times" key={`${prog.id}${day}`}>
                {slots.map((t, i) => <button key={t} type="button" style={{ "--i": i } as CSSProperties} aria-pressed={t === time} onClick={() => { buzz(6); setTime(t); }}>{t}</button>)}
              </div>
            </fieldset>
            <div className="bk-in">
              <label className="bk-label" htmlFor="bk-name">Your name</label>
              <div ref={box} className={`bk-field${err && name.trim().length < 2 ? " bad" : ""}`}>
                <input ref={field} id="bk-name" autoComplete="given-name" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} placeholder="So we know who to expect" aria-invalid={!!err && name.trim().length < 2} aria-describedby="bk-err" />
                {ghost ? <span className="ghost" aria-hidden>{ghost.split(" ").map((w, i) => <i key={i} style={{ "--i": i } as CSSProperties}>{w}&nbsp;</i>)}</span> : null}
                {name ? <button type="button" className="x" onClick={clear} aria-label="Clear name"><svg viewBox="0 0 12 12" width="10" height="10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden><path d="M2.500 2.500l7 7M9.500 2.500l-7 7" /></svg></button> : null}
              </div>
              <p id="bk-err" className="bk-err" role="alert">{err && name.trim().length < 2 ? "Please add your name first." : ""}</p>
              <label className="bk-check">
                <input type="checkbox" checked={trek} onChange={(e) => { buzz(6); setTrek(e.target.checked); }} />
                <span className="box"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path pathLength={1} d="M3.500 8.500l3 3 6-6.500" /></svg></span>
                Tell me about the next trek too
              </label>
            </div>
            <div className="bk-in">
              <SlideToConfirm label="Slide to confirm" locked={!day ? "Pick a day first" : !time ? "Pick a time first" : null} state={state} onConfirm={confirm} />
              <p className="bk-note">Free, no card. We confirm on WhatsApp during open hours, Mon–Sat {hours[0].morning} and {hours[0].evening}{sunday ? `, Sunday ${sunday.morning}` : ""}.</p>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
