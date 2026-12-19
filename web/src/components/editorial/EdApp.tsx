"use client";

import { useEffect, useRef, useState } from "react";
import { waLink, type Trek } from "@f7/content";
import { gsap, prefersReducedMotion, useGSAP } from "@/lib/gsap";

type Props = { nextTrek: Trek | null; foodCount: number };

const EARLY = waLink("Hi Fitness 7! Please add me to the early-access list for the Fitness 7 app.");

/**
 * The member app, shown as part of what a plan buys: four things it does and
 * a phone that flips through them. It sits right after the prices so it adds
 * value to the plans. No scroll pinning. Screens are drawn in code, in the
 * site's colours; their times, meals and names are sample content.
 */
export function EdApp({ nextTrek, foodCount }: Props) {
  const root = useRef<HTMLElement>(null);
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const foods = `${(Math.floor(foodCount / 100) * 100).toLocaleString("en-IN")}+`;

  const features = [
    { k: "Book", title: "Book your slot", line: "See today's classes, take a spot, and check in at the desk with a code." },
    { k: "Eat", title: "Track your food", line: `${foods} Indian foods. Type "2 idli" or snap your plate.` },
    { k: "Progress", title: "See your progress", line: "Streaks, weekly goals and the muscles you trained." },
    { k: "Squad", title: "Treks and your squad", line: "Book the monthly trek and see who's going." },
  ];

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const q = gsap.utils.selector(root);
      gsap.fromTo(q(".ed-app-phone"), { y: 60, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.3, ease: "expo.out", scrollTrigger: { trigger: root.current, start: "top 75%" } });
      gsap.fromTo(q(".ed-app-copy > *"), { y: 22, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1, stagger: 0.06, ease: "expo.out", scrollTrigger: { trigger: root.current, start: "top 75%" } });
    },
    { scope: root },
  );

  // The phone moves on by itself; hovering or tapping a feature holds it.
  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => setI((x) => (x + 1) % features.length), 4200);
    return () => clearInterval(t);
  }, [paused, features.length]);

  return (
    <section ref={root} id="app" className="ed-app" aria-label="The Fitness 7 app">
      <div className="ed-app-copy">
        <p className="ed-eyebrow">Included with every plan</p>
        <h2 className="ed-serif">The Fitness 7 app, <em className="ed-italic">free for members.</em></h2>
        <ul className="ed-app-list" onMouseLeave={() => setPaused(false)}>
          {features.map((f, k) => (
            <li key={f.k}>
              <button
                type="button"
                className={k === i ? "on" : ""}
                aria-pressed={k === i}
                onMouseEnter={() => { setPaused(true); setI(k); }}
                onFocus={() => { setPaused(true); setI(k); }}
                onClick={() => { setPaused(true); setI(k); }}
              >
                <span className="t">{f.title}</span>
                <span className="l">{f.line}</span>
                <span className="bar" aria-hidden><em key={`${i}-${paused}`} className={k === i && !paused ? "run" : k === i ? "full" : ""} /></span>
              </button>
            </li>
          ))}
        </ul>
        <div className="ed-app-cta">
          <span className="ed-app-badge"><i aria-hidden /> Android app · coming soon</span>
          <a className="ed-app-early" href={EARLY} target="_blank" rel="noopener noreferrer">Get early access on WhatsApp</a>
        </div>
      </div>

      <div className="ed-app-stage">
        <div className="ed-app-phone" aria-hidden>
          <div className="notch" />
          <div className="screen">
            <ScreenBook on={i === 0} />
            <ScreenFood on={i === 1} />
            <ScreenProgress on={i === 2} />
            <ScreenSquad on={i === 3} trek={nextTrek} />
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------- phone screens ---------------- */

/** A drawn stand-in for the check-in code: finder squares and a fixed dot pattern. */
function QR() {
  const n = 21;
  const cells: [number, number][] = [];
  const finder = (x: number, y: number) => x < 8 && y < 8;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      if (finder(x, y) || finder(n - 1 - x, y) || finder(x, n - 1 - y)) continue;
      if (((x * 7 + y * 13 + x * y) % 5) < 2) cells.push([x, y]);
    }
  const box = (x: number, y: number) => (
    <g key={`${x}-${y}`}>
      <rect x={x} y={y} width="7" height="7" fill="currentColor" />
      <rect x={x + 1} y={y + 1} width="5" height="5" fill="#fff" />
      <rect x={x + 2} y={y + 2} width="3" height="3" fill="currentColor" />
    </g>
  );
  return (
    <svg className="qr" viewBox={`-1 -1 ${n + 2} ${n + 2}`} shapeRendering="crispEdges">
      <rect x="-1" y="-1" width={n + 2} height={n + 2} fill="#fff" />
      {box(0, 0)}{box(n - 7, 0)}{box(0, n - 7)}
      {cells.map(([x, y]) => <rect key={`${x}.${y}`} x={x} y={y} width="1" height="1" fill="currentColor" />)}
    </svg>
  );
}

function Top({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="s-top">
      <div>
        <small>{sub}</small>
        <b>{title}</b>
      </div>
      <span className="s-av">P</span>
    </div>
  );
}

function ScreenBook({ on }: { on: boolean }) {
  const [days, setDays] = useState<{ d: string; n: number }[]>([]);
  // Dates are the visitor's own, so they are filled in after the page loads.
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const now = new Date();
      setDays(Array.from({ length: 5 }, (_, k) => {
        const x = new Date(now.getFullYear(), now.getMonth(), now.getDate() + k);
        return { d: k === 0 ? "Today" : x.toLocaleDateString("en-IN", { weekday: "short" }), n: x.getDate() };
      }));
    });
    return () => cancelAnimationFrame(id);
  }, []);
  const slots = [
    { t: "6:00 AM", n: "Strength block", c: "Barbell · 60 min", left: 4, booked: true },
    { t: "7:15 AM", n: "Conditioning", c: "Kettlebell + rope · 45 min", left: 7 },
    { t: "10:00 AM", n: "Ladies' hour", c: "Coach-led · 60 min", left: 9 },
    { t: "6:30 PM", n: "Mobility & core", c: "Floor · 40 min", left: 12 },
  ];
  return (
    <div className={`s${on ? " on" : ""}`}>
      <Top sub="Good morning" title="Today's classes" />
      <div className="s-days">
        {days.map((x, k) => (
          <span key={k} className={k === 0 ? "on" : ""}><small>{x.d}</small>{x.n}</span>
        ))}
      </div>
      <div className="s-list">
        {slots.map((s) => (
          <div key={s.t} className={`s-slot${s.booked ? " booked" : ""}`}>
            <span className="tm">{s.t}</span>
            <span className="nm"><b>{s.n}</b><small>{s.c}</small></span>
            <span className="bk">{s.booked ? "Booked" : `${s.left} left`}</span>
          </div>
        ))}
      </div>
      <div className="s-check"><QR /> <span><b>Check in at the desk</b><small>Show this code when you walk in</small></span></div>
    </div>
  );
}

function ScreenFood({ on }: { on: boolean }) {
  const eaten = 1240;
  const goal = 1800;
  const r = 54;
  const c = 2 * Math.PI * r;
  return (
    <div className={`s${on ? " on" : ""}`}>
      <Top sub="Food tracker" title="Today" />
      <div className="s-ring">
        <svg viewBox="0 0 140 140">
          <circle cx="70" cy="70" r={r} className="bg" />
          <circle cx="70" cy="70" r={r} className="fg" style={{ strokeDasharray: c, strokeDashoffset: on ? c * (1 - eaten / goal) : c }} />
        </svg>
        <div className="mid"><b>{eaten.toLocaleString("en-IN")}</b><small>of {goal.toLocaleString("en-IN")} kcal</small></div>
      </div>
      <div className="s-macros">
        {[["Protein", 0.62], ["Carbs", 0.74], ["Fat", 0.48]].map(([n, v]) => (
          <span key={n as string}><small>{n}</small><i><em style={{ width: on ? `${(v as number) * 100}%` : 0 }} /></i></span>
        ))}
      </div>
      <div className="s-meals">
        <div><b>Breakfast</b><span>Ragi dosa ×2, sambar</span><em>312</em></div>
        <div><b>Lunch</b><span>Chicken biryani, raita</span><em>586</em></div>
        <div><b>Snack</b><span>Banana, black coffee</span><em>112</em></div>
      </div>
      <div className="s-snap"><span>＋ Type a meal</span><span className="cam">Snap a plate</span></div>
    </div>
  );
}

function ScreenProgress({ on }: { on: boolean }) {
  const weeks = [2, 3, 3, 4, 2, 4];
  return (
    <div className={`s${on ? " on" : ""}`}>
      <Top sub="This week" title="Your progress" />
      <div className="s-streak">
        <div><b>5</b><small>week streak</small></div>
        <div><b>3/4</b><small>sessions this week</small></div>
      </div>
      <div className="s-week">
        {["M", "T", "W", "T", "F", "S", "S"].map((d, k) => (
          <span key={k} className={[0, 2, 5].includes(k) ? "done" : k === 6 ? "next" : ""}>{d}</span>
        ))}
      </div>
      <p className="s-h">Muscles trained</p>
      <div className="s-chips">
        {["Quads", "Glutes", "Back", "Core", "Shoulders"].map((m, k) => <span key={m} className={k < 3 ? "hot" : ""}>{m}</span>)}
      </div>
      <p className="s-h">Last 6 weeks</p>
      <div className="s-bars">
        {weeks.map((w, k) => <span key={k} style={{ height: on ? `${w * 22}%` : "6%" }} className={k === weeks.length - 1 ? "now" : ""} />)}
      </div>
    </div>
  );
}

function ScreenSquad({ on, trek }: { on: boolean; trek: Trek | null }) {
  const rows = [
    { n: "You", v: 4, me: true },
    { n: "A. Ravi", v: 4 },
    { n: "K. Priya", v: 3 },
    { n: "S. Arun", v: 2 },
  ];
  return (
    <div className={`s${on ? " on" : ""}`}>
      <Top sub="Your squad" title="This month" />
      <div className="s-trek">
        <small>Next trek{trek ? ` · ${trek.month}` : ""}</small>
        <b>{trek ? trek.title : "Sunrise hill trek"}</b>
        <span>{trek ? `${trek.distanceKm} km · ${trek.slotsLeft} slots left` : "Once a month · members first"}</span>
        <em>Book a slot</em>
      </div>
      <p className="s-h">Squad leaderboard · sessions this week</p>
      <div className="s-board">
        {rows.map((r, k) => (
          <div key={r.n} className={r.me ? "me" : ""}>
            <span className="rk">{k + 1}</span>
            <span className="av">{r.n[0]}</span>
            <b>{r.n}</b>
            <i><em style={{ width: on ? `${r.v * 25}%` : 0 }} /></i>
            <span className="v">{r.v}</span>
          </div>
        ))}
      </div>
      <div className="s-invite">Invite a friend to your squad</div>
    </div>
  );
}
