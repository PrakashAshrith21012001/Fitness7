"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { markPresentNow, undoPresentNow } from "@/app/admin/attendance-actions";
import { SubmitButton } from "./SubmitButton";
import { useInstant } from "./useInstant";

const Problem = ({ text }: { text: string | null }) => (text ? <p role="alert" className="tone-red mb-2 text-sm font-semibold">{text}</p> : null);

export function FoundMembers({ people }: { people: { id: string; name: string; phone: string; inToday: boolean; badge: ReactNode }[] }) {
  const { changed, error, run } = useInstant<true>();
  return (
    <>
      <div className="mt-3"><Problem text={error} /></div>
      <ul className="divide-y divide-line">
        {people.map((m) => (
          <li key={m.id} className="flex items-center gap-3 py-2.5">
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{m.name || "—"}</p>
              <p className="text-xs text-muted">{m.phone}</p>
            </div>
            {m.badge}
            {m.inToday || changed[m.id] ? <span role="status" className="inline-flex min-h-[44px] items-center text-sm font-semibold">✓ In today</span> : (
              <form action={() => run(m.id, true, () => markPresentNow(m.id))}>
                <button type="submit" className="btn-green min-h-[44px] whitespace-nowrap px-5">Check in</button>
              </form>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}

export function DayList({ rows, canUndo }: { rows: { id: string; name: string; time: string; how: string; badge: ReactNode }[]; canUndo: boolean }) {
  const { changed, error, run } = useInstant<true>();
  return (
    <>
      <Problem text={error} />
      <ul className="divide-y divide-line">
        {rows.filter((r) => !changed[r.id]).map((r) => (
          <li key={r.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
            <span className="w-20 shrink-0 text-sm text-muted tabular-nums">{r.time}</span>
            <div className="min-w-0 flex-1">
              <Link href={`/admin/members/${r.id}`} prefetch={false} className="font-semibold hover:underline">{r.name}</Link>
              <p className="text-xs text-muted">{r.how}</p>
            </div>
            {r.badge}
            {canUndo ? (
              <form action={() => run(r.id, true, () => undoPresentNow(r.id))}>
                <SubmitButton confirm="Yes, remove" className="min-h-[44px] px-2 text-sm text-muted underline" aria-label={`Remove ${r.name}'s check-in`}>Undo</SubmitButton>
              </form>
            ) : null}
          </li>
        ))}
      </ul>
    </>
  );
}
