"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { SLOT_SECONDS } from "./slot";

type Data = { svg: string; expiresIn: number; count: number; latest: { id: string; name: string; at: string }[] };
const time = (iso: string) => new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

export function DeskScreen({ gym }: { gym: string }) {
  const [d, setD] = useState<Data | null>(null);
  const [offline, setOffline] = useState(false);
  const [left, setLeft] = useState(SLOT_SECONDS);
  const ends = useRef(0);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/attendance-qr", { cache: "no-store" });
      if (res.status === 401) {
        const j = (await res.json().catch(() => ({}))) as { needsRefresh?: boolean };
        window.location.href = j.needsRefresh ? "/admin/refresh?next=/admin/attendance-screen" : "/admin/login";
        return;
      }
      if (!res.ok) throw new Error();
      const j = (await res.json()) as Data;
      ends.current = Date.now() + j.expiresIn * 1000;
      setD(j);
      setOffline(false);
    } catch {
      setOffline(true);
    }
  }, []);

  useEffect(() => {
    void load();
    const poll = setInterval(load, 5000); // new names within 5 s; the QR itself changes every 30 s
    const tick = setInterval(() => setLeft(Math.max(0, Math.ceil((ends.current - Date.now()) / 1000))), 500);
    return () => { clearInterval(poll); clearInterval(tick); };
  }, [load]);

  // keep the tablet awake while this page is open
  useEffect(() => {
    let lock: { release: () => Promise<void> } | null = null;
    const get = async () => {
      try { lock = await (navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } }).wakeLock?.request("screen") ?? null; } catch { /* not supported */ }
    };
    const onShow = () => { if (document.visibilityState === "visible") void get(); };
    void get();
    document.addEventListener("visibilitychange", onShow);
    return () => { document.removeEventListener("visibilitychange", onShow); void lock?.release().catch(() => {}); };
  }, []);

  return (
    <main className="grid min-h-dvh items-center gap-8 bg-paper p-6 text-fg md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:p-12">
      <div className="mx-auto w-full max-w-[min(80vh,560px)]">
        <div className="relative overflow-hidden rounded-[28px] bg-[#ffffff] p-4 shadow-[0_30px_80px_-40px_rgba(18,19,22,0.5)]">
          {d ? <div role="img" aria-label="Check-in QR code" className={offline ? "opacity-10" : undefined} dangerouslySetInnerHTML={{ __html: d.svg }} /> : <div className="aspect-square animate-pulse rounded-2xl bg-surface-2" />}
          {offline ? <p className="absolute inset-0 grid place-items-center p-8 text-center text-xl font-bold text-[#121316]">No internet. Mark members at the desk until this comes back.</p> : null}
        </div>
        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-line" aria-hidden><div className="h-full rounded-full bg-[var(--p-accent)] transition-[width] duration-500 ease-linear" style={{ width: `${(left / SLOT_SECONDS) * 100}%` }} /></div>
        <p className="mt-2 text-center text-muted">New code in {left} seconds</p>
      </div>
      <div>
        <p className="font-semibold text-muted">{gym}</p>
        <h1 className="mt-2 font-display text-5xl font-bold leading-[1.05] md:text-6xl">Scan to check in</h1>
        <p className="mt-4 max-w-md text-xl text-muted">Point your phone camera or the Fitness 7 app at the code.</p>
        <p className="mt-8 text-xl"><b className="text-3xl tabular-nums">{d?.count ?? 0}</b> trained today</p>
        <ul className="mt-4 max-w-md divide-y divide-line" aria-live="polite">
          {(d?.latest ?? []).map((r) => <li key={r.id} className="flex justify-between py-3 text-lg"><span className="font-semibold">{r.name}</span><span className="text-muted tabular-nums">{time(r.at)}</span></li>)}
        </ul>
        <Link href="/admin/attendance" className="mt-8 inline-flex min-h-[44px] items-center text-sm text-muted underline">Back to attendance</Link>
      </div>
    </main>
  );
}
