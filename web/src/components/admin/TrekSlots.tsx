"use client";

import Link from "next/link";
import { setReservationNow } from "@/app/admin/actions";
import { Badge } from "./ui";
import { SubmitButton } from "./SubmitButton";
import { useInstant } from "./useInstant";

type Status = "held" | "confirmed" | "cancelled";
const TONE = { held: "amber", confirmed: "lime", cancelled: "muted" } as const;

export function TrekSlots({ trekId, slots }: { trekId: string; slots: { id: string; name: string; line: string; status: Status; whatsapp: string | null }[] }) {
  const { changed, error, run } = useInstant<Status>();
  const set = (id: string, to: Status) => () => run(id, to, () => setReservationNow(trekId, id, to));
  return (
    <>
      {error ? <p role="alert" className="tone-red mb-2 text-sm font-semibold">{error}</p> : null}
      <ul className="divide-y divide-line">
        {slots.map((r) => {
          const status = changed[r.id] ?? r.status;
          return (
            <li key={r.id} className="flex flex-wrap items-center gap-3 py-2.5">
              <div className="min-w-0 basis-full sm:flex-1 sm:basis-0">
                <Link href={`/admin/members/${r.id}`} prefetch={false} className="font-semibold hover:underline">{r.name}</Link>
                <p className="text-xs text-muted">{r.line}</p>
              </div>
              <Badge tone={TONE[status]}>{status}</Badge>
              {r.whatsapp ? <a href={r.whatsapp} target="_blank" rel="noreferrer" className="text-sm text-lime underline">WhatsApp</a> : null}
              {status !== "confirmed" ? <form action={set(r.id, "confirmed")}><button type="submit" className="min-h-[44px] rounded-full border border-line px-4 text-sm font-bold">Confirm paid</button></form> : null}
              {status !== "cancelled" ? <form action={set(r.id, "cancelled")}><SubmitButton confirm="Yes, cancel slot" className="min-h-[44px] px-2 text-sm font-bold text-lime">Cancel</SubmitButton></form> : null}
            </li>
          );
        })}
      </ul>
    </>
  );
}
