"use client";

import { useCallback, useEffect, useRef, useState, type AnchorHTMLAttributes, type CSSProperties, type ReactNode } from "react";
import { wa } from "@f7/content";
import { prefersReducedMotion } from "@/lib/gsap";

/**
 * The small touches: each one answers a tap or a hover, so the page feels
 * alive under the finger. Styles are in craft.css; everything goes quiet for
 * visitors who ask for less motion.
 */

export const buzz = (ms: number | number[] = 10) => {
  try {
    navigator.vibrate?.(ms);
  } catch {}
};

/* ---- Booking: any link can open the on-page booking screen. Without JS it is a plain WhatsApp link. ---- */
export function openBooking(from: Element | null, programme?: string) {
  const r = from?.getBoundingClientRect();
  window.dispatchEvent(new CustomEvent("f7:book", { detail: { rect: r ? { l: r.left, t: r.top, r: r.right, b: r.bottom } : null, programme, from } }));
}
export function BookLink({ programme, children, onClick, ...rest }: { programme?: string } & AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a
      href={wa.trial()}
      target="_blank"
      rel="noopener noreferrer"
      aria-haspopup="dialog"
      {...rest}
      onClick={(e) => {
        onClick?.(e);
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        openBooking(e.currentTarget, programme);
      }}
    >
      {children}
    </a>
  );
}

/* ---- Digits that pop in one after another when the number changes ---- */
export function PopNumber({ value }: { value: string }) {
  return (
    <span className="cr-pop">
      <span className="cr-sr">{value}</span>
      <span aria-hidden key={value}>
        {[...value].map((c, i) => (
          <i key={i} style={{ "--i": i } as CSSProperties}>{c}</i>
        ))}
      </span>
    </span>
  );
}

/* ---- One line of text giving way to another through a soft blur ---- */
export function TextSwap({ text, shimmer }: { text: string; shimmer?: boolean }) {
  const [cur, setCur] = useState(text);
  const [old, setOld] = useState<string | null>(null);
  if (text !== cur) {
    setOld(cur);
    setCur(text);
  }
  return (
    <span className="cr-swap">
      {old !== null ? <span key={`o${old}`} className="out" aria-hidden onAnimationEnd={() => setOld(null)}>{old}</span> : null}
      <span key={cur} className={`${old !== null ? "in" : ""}${shimmer ? " cr-shimmer" : ""}`}>{cur}</span>
    </span>
  );
}

/* ---- Two icons trading places with scale and blur ---- */
export function IconSwap({ on, a, b }: { on: boolean; a: ReactNode; b: ReactNode }) {
  return (
    <span className={`cr-icons${on ? " on" : ""}`} aria-hidden>
      <span>{a}</span>
      <span>{b}</span>
    </span>
  );
}

/* ---- A heading whose second line trails the first ---- */
export function TwoLine({ a, b, className = "" }: { a: ReactNode; b: ReactNode; className?: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const el = ref.current!;
    if (prefersReducedMotion() || el.getBoundingClientRect().top < window.innerHeight * 0.6) return;
    el.classList.add("pre");
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      el.classList.remove("pre");
      io.disconnect();
    }, { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <h2 ref={ref} className={`ed-serif cr-two ${className}`}>
      <span>{a}</span> <span>{b}</span>
    </h2>
  );
}

/* ---- Confetti that shoots out of a button; some of it lands back on top ---- */
export function confetti(target: Element) {
  if (prefersReducedMotion()) return;
  const b = target.getBoundingClientRect();
  const c = document.createElement("canvas");
  c.className = "cr-confetti";
  c.setAttribute("aria-hidden", "true");
  const k = Math.min(window.devicePixelRatio || 1, 2);
  const W = window.innerWidth, H = window.innerHeight;
  c.width = W * k;
  c.height = H * k;
  const g = c.getContext("2d");
  if (!g) return;
  g.scale(k, k);
  document.body.appendChild(c);
  const colours = ["#8cba3d", "#d9ff7a", "#f3f4ef", "#5f8a22", "#ff9d4d"];
  const bits = Array.from({ length: 120 }, (_, i) => {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.3, v = 380 + Math.random() * 620;
    return { x: b.left + b.width * (0.2 + Math.random() * 0.6), y: b.top + 4, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: Math.random() * 6, w: (Math.random() - 0.5) * 14, s: 5 + Math.random() * 5, col: colours[i % colours.length], rest: false };
  });
  let last = performance.now();
  const t0 = last;
  const step = (now: number) => {
    const dt = Math.min(0.033, (now - last) / 1000), age = (now - t0) / 1000;
    last = now;
    g.clearRect(0, 0, W, H);
    g.globalAlpha = Math.max(0, Math.min(1, (3.6 - age) / 0.7));
    for (const p of bits) {
      if (!p.rest) {
        p.vy += 1250 * dt;
        p.vx *= 1 - 1.4 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.r += p.w * dt;
        if (p.vy > 0 && p.y >= b.top - 2 && p.y <= b.top + 22 && p.x > b.left + b.height / 3 && p.x < b.right - b.height / 3) {
          p.rest = true;
          p.y = b.top - 2;
          p.r = (Math.random() - 0.5) * 0.5;
        }
      }
      g.save();
      g.translate(p.x, p.y);
      g.rotate(p.r);
      g.fillStyle = p.col;
      g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
      g.restore();
    }
    if (age < 3.6) requestAnimationFrame(step);
    else c.remove();
  };
  requestAnimationFrame(step);
}

/* ---- Slide to confirm. Says why when it is not ready. Enter works too. ---- */
export function SlideToConfirm({ label, locked, state, onConfirm }: { label: string; locked: string | null; state: "idle" | "busy" | "done"; onConfirm: () => boolean }) {
  const track = useRef<HTMLDivElement>(null);
  const [x, setX] = useState(0);
  const [drag, setDrag] = useState(false);
  const [why, setWhy] = useState(false);
  const start = useRef(0);
  const max = () => (track.current ? track.current.clientWidth - 60 : 1);
  const tell = () => {
    setWhy(true);
    buzz([8, 40, 8]);
    window.setTimeout(() => setWhy(false), 2000);
  };
  const finish = () => {
    if (locked) return tell();
    if (onConfirm()) buzz(18);
    setX(0);
  };
  const idle = state === "idle";
  return (
    <div className="cr-slide-wrap">
      <span className={`cr-why${why && locked ? " on" : ""}`} role="status">{why && locked ? locked : ""}</span>
      <div
        ref={track}
        className={`cr-slide ${state}${locked ? " locked" : ""}${drag ? " drag" : ""}`}
        style={{ "--x": `${x}px` } as CSSProperties}
        onPointerDown={() => locked && idle && tell()}
      >
        <span className="fill" />
        <span className="lbl"><TextSwap text={state === "busy" ? "Writing your message…" : state === "done" ? "Message ready" : label} shimmer={state === "busy" || (idle && !locked)} /></span>
        <button
          type="button"
          aria-label={`${label}. Drag right, or press Enter.`}
          aria-disabled={!!locked}
          disabled={!idle}
          className="knob"
          onPointerDown={(e) => {
            if (locked || !idle) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            start.current = e.clientX;
            setDrag(true);
          }}
          onPointerMove={(e) => drag && setX(Math.max(0, Math.min(max(), e.clientX - start.current)))}
          onPointerUp={() => {
            if (!drag) return;
            setDrag(false);
            if (x > max() * 0.82) finish();
            else setX(0);
          }}
          onPointerCancel={() => { setDrag(false); setX(0); }}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); finish(); } }}
          onClick={(e) => { if (e.detail === 0) finish(); }}
        >
          {state === "busy" ? <span className="spin" /> : state === "done" ? <Check /> : <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M5 5l5 5-5 5M10 5l5 5-5 5" /></svg>}
        </button>
      </div>
    </div>
  );
}

/** A tick that draws itself, arriving out of a heavy blur. */
export function Check() {
  return (
    <svg className="cr-check" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path pathLength={1} d="M4.5 10.5l3.6 3.6 7.4-8" />
    </svg>
  );
}

/* ---- Press and hold for something you may not want to do by accident ---- */
export function HoldButton({ label, holding, onDone }: { label: string; holding: string; onDone: () => void }) {
  const [on, setOn] = useState(false);
  const t = useRef<number | undefined>(undefined);
  const begin = () => {
    if (t.current) return;
    setOn(true);
    t.current = window.setTimeout(() => {
      t.current = undefined;
      setOn(false);
      buzz(20);
      onDone();
    }, 900);
  };
  const stop = () => {
    window.clearTimeout(t.current);
    t.current = undefined;
    setOn(false);
  };
  useEffect(() => () => window.clearTimeout(t.current), []);
  return (
    <button
      type="button"
      className={`cr-hold${on ? " on" : ""}`}
      onPointerDown={begin}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (!e.repeat) begin(); } }}
      onKeyUp={stop}
      onBlur={stop}
    >
      <span className="fill" />
      <span className="txt"><TextSwap text={on ? holding : label} /></span>
    </button>
  );
}

/* ---- Heart that pops, with scattered sparks ---- */
export function Heart({ on, label, onToggle }: { on: boolean; label: string; onToggle: () => void }) {
  const [burst, setBurst] = useState(0);
  return (
    <button
      type="button"
      data-cursor=""
      className={`cr-heart${on ? " on" : ""}`}
      aria-pressed={on}
      aria-label={label}
      title={label}
      onKeyDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        if (!on) { setBurst((n) => n + 1); buzz(14); }
        onToggle();
      }}
    >
      <svg viewBox="0 0 24 24" aria-hidden><path d="M12 20.4S3.6 15.6 3.6 9.5A4.6 4.6 0 0 1 12 6.9a4.6 4.6 0 0 1 8.4 2.6c0 6.1-8.4 10.9-8.4 10.9Z" /></svg>
      {burst ? <span key={burst} className="bits" aria-hidden>{Array.from({ length: 9 }, (_, i) => <i key={i} style={{ "--a": `${i * 40 + 12}deg`, "--d": `${20 + ((i * 7) % 11)}px` } as CSSProperties} />)}</span> : null}
    </button>
  );
}

/* ---- Switch that overshoots a little and settles ---- */
export function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} className={`cr-switch${on ? " on" : ""}`} onClick={() => { buzz(8); onChange(!on); }}>
      <span className="rail"><i /></span>
      {label}
    </button>
  );
}

/* ---- Copy button that says "Copied", then goes back ---- */
export function CopyButton({ text, label }: { text: string; label: string }) {
  const [ok, setOk] = useState<"no" | "yes" | "fail">("no");
  const t = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(t.current), []);
  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(text);
      setOk("yes");
      buzz(10);
    } catch {
      setOk("fail");
    }
    window.clearTimeout(t.current);
    t.current = window.setTimeout(() => setOk("no"), 1900);
  }, [text]);
  return (
    <button type="button" className={`cr-copy${ok === "yes" ? " ok" : ""}`} onClick={copy} aria-live="polite">
      <IconSwap
        on={ok === "yes"}
        a={<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="5.5" y="5.5" width="8" height="8" rx="2" /><path d="M10.500 3.500V3a1.500 1.500 0 0 0-1.500-1.500H3A1.500 1.500 0 0 0 1.500 3v6A1.500 1.500 0 0 0 3 10.500h.5" /></svg>}
        b={<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3.500 8.500l3 3 6-6.500" /></svg>}
      />
      <TextSwap text={ok === "yes" ? "Copied" : ok === "fail" ? "Couldn't copy" : label} />
    </button>
  );
}

/* ---- Tilt toward the cursor with a glare that follows it ---- */
export function Tilt({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={ref}
      className={`cr-tilt ${className}`}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse" || prefersReducedMotion()) return;
        const el = ref.current!, r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        el.style.setProperty("--ry", `${(x - 0.5) * 18}deg`);
        el.style.setProperty("--rx", `${(0.5 - y) * 14}deg`);
        el.style.setProperty("--gx", `${x * 100}%`);
        el.style.setProperty("--gy", `${y * 100}%`);
      }}
      onPointerLeave={() => {
        ref.current?.style.setProperty("--ry", "0deg");
        ref.current?.style.setProperty("--rx", "0deg");
      }}
    >
      <div className="in">{children}<i className="glare" aria-hidden /></div>
    </div>
  );
}

/* ---- Round photos; the one you touch lifts, and its neighbours lift a little too ---- */
export function PhotoGroup({ items, more }: { items: { id: string; label: string; image: string }[]; more: string }) {
  const [h, setH] = useState(-1);
  return (
    <div className="cr-group" onPointerLeave={() => setH(-1)}>
      <div className="row">
        {items.map((x, i) => {
          const d = h < 0 ? 9 : Math.abs(h - i);
          return (
            <button
              key={x.id}
              type="button"
              aria-label={`${x.label}: try it free`}
              style={{ "--y": `${d === 0 ? -14 : d === 1 ? -7 : d === 2 ? -2 : 0}px`, "--s": d === 0 ? 1.14 : 1, zIndex: d === 0 ? 9 : i } as CSSProperties}
              onPointerEnter={() => setH(i)}
              onFocus={() => setH(i)}
              onBlur={() => setH(-1)}
              onClick={(e) => openBooking(e.currentTarget, x.id)}
            >
              <img src={x.image.replace(/(moment-\d)\.webp$/, "$1-s.webp")} alt="" width={330} height={440} loading="lazy" decoding="async" />
            </button>
          );
        })}
      </div>
      <p><TextSwap text={h < 0 ? more : items[h].label} /></p>
    </div>
  );
}

/* ---- Three photos in a pile that spring open ---- */
export function CardStack({ images, href, caption }: { images: string[]; href: string; caption: string }) {
  const ref = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    if (!window.matchMedia("(hover: none)").matches) return;
    const el = ref.current!;
    const io = new IntersectionObserver(([e]) => el.classList.toggle("fan", e.isIntersecting), { threshold: 0.8 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <a ref={ref} href={href} className="cr-stack">
      <span className="pile" aria-hidden>{images.map((s) => <img key={s} src={s} alt="" loading="lazy" />)}</span>
      <span className="cap">{caption}</span>
    </a>
  );
}
