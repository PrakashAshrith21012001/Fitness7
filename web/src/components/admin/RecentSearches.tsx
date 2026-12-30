"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const KEY = "f7-admin-searches";

/** The last few people looked up on this computer, one tap away. A search only counts once it found someone. */
export function RecentSearches({ q, found }: { q: string; found: boolean }) {
  const [list, setList] = useState<string[]>([]);
  useEffect(() => {
    let l: string[] = [];
    try { l = JSON.parse(localStorage.getItem(KEY) ?? "[]"); } catch {}
    const now = q.trim();
    if (now && found) {
      l = [now, ...l.filter((x) => x.toLowerCase() !== now.toLowerCase())].slice(0, 6);
      try { localStorage.setItem(KEY, JSON.stringify(l)); } catch {}
    }
    setList(l);
  }, [q, found]);
  const shown = list.filter((x) => x !== q.trim());
  if (!shown.length) return null;
  const clear = () => { setList([]); try { localStorage.removeItem(KEY); } catch {} };
  return (
    <p className="mt-3 flex flex-wrap items-center gap-x-1 text-sm text-muted">
      <span className="mr-1">Recent</span>
      {shown.map((x) => <Link key={x} href={`/admin/members?q=${encodeURIComponent(x)}`} className="inline-flex min-h-[40px] items-center rounded-full px-3 font-semibold text-white hover:bg-surface-2">{x}</Link>)}
      <button type="button" onClick={clear} className="min-h-[40px] px-3 underline">Clear</button>
    </p>
  );
}
