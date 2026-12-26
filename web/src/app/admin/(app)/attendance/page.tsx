import Link from "next/link";
import type { Metadata } from "next";
import { can, currentStaff } from "@/server/admin-auth";
import { istToday, plusDays } from "@/server/admin-data";
import { dayList, findForDesk, posterVersion, SOURCE_LABEL } from "@/server/attendance";
import { markPresentAction, posterAction, undoPresentAction } from "@/app/admin/attendance-actions";
import { dayMonth, dayMonthYear, isIso, phoneDisplay, stageOf } from "@/lib/billing";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { Badge, Button, Card, Empty, Flash, inputCls, Stat } from "@/components/admin/ui";
import { MigrationNotice } from "@/components/admin/MigrationNotice";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Attendance" };

const time = (iso: string) => new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
const pill = "inline-flex min-h-[44px] items-center rounded-full border border-line px-4 text-sm font-bold";

function PlanBadge({ plan, end, today }: { plan: string | null; end: string | null; today: string }) {
  const { stage, days } = stageOf(end, today);
  if (stage === "none") return <Badge>no plan</Badge>;
  if (days >= 0) return <Badge tone={days <= 7 ? "amber" : "lime"}>{days <= 7 ? `ends ${dayMonth(end!)}` : plan ?? "active"}</Badge>;
  return <Badge tone="red">ended {dayMonth(end!)}</Badge>;
}

/** /admin/attendance — the QR, today's list, and checking someone in by hand. */
export default async function AttendancePage({ searchParams }: { searchParams: Promise<{ date?: string; q?: string; ok?: string; error?: string }> }) {
  const sp = await searchParams;
  const today = istToday();
  const date = isIso(sp.date ?? "") && sp.date! <= today ? sp.date! : today;
  const q = sp.q ?? "";
  const [{ staff }, { ready, rows }, poster, found] = await Promise.all([currentStaff(), dayList(date), posterVersion(), findForDesk(q)]);
  const isToday = date === today;
  const inAlready = new Set(isToday ? rows.map((r) => r.member_id) : []);
  const needRenewal = rows.filter((r) => !r.renews_on || r.renews_on < today).length;
  const scanned = rows.filter((r) => r.source === "screen" || r.source === "poster").length;

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-display text-3xl font-bold">Attendance</h1>
        <div className="flex items-center gap-2">
          <Link href={`/admin/attendance?date=${plusDays(date, -1)}`} className={pill} aria-label="Previous day">←</Link>
          <span className="min-w-32 text-center font-semibold">{isToday ? "Today" : dayMonthYear(date)}</span>
          {isToday ? <span className={cn(pill, "opacity-40")} aria-hidden>→</span> : <Link href={`/admin/attendance?date=${plusDays(date, 1)}`} className={pill} aria-label="Next day">→</Link>}
        </div>
      </header>
      <div className="mt-4"><Flash ok={sp.ok} error={sp.error} /></div>
      {!ready ? <MigrationNotice file="migration-007-attendance-crm.sql" what="how each member checked in, session ratings and the wall poster can't be saved" /> : null}

      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <Card title="Check-in QR">
          <p className="text-sm text-muted">Open this on a tablet or the desk computer. Members scan it with their phone camera or the app. The code changes every 30 seconds, so a photo of it won&apos;t work from home.</p>
          <Link href="/admin/attendance-screen" className="btn-green mt-4 min-h-[48px] px-6">Open check-in QR</Link>
          {can(staff, "admin") ? (
            <div className="mt-6 border-t border-line pt-4">
              <p className="font-semibold">No spare screen? Print a poster</p>
              <p className="mt-1 text-sm text-muted">A printed code stays the same, so someone could photograph it and check in from outside. Making a new poster stops the old one.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {poster.version ? <Link href="/admin/attendance-poster" className={pill}>Print poster {poster.version}</Link> : null}
                <form action={posterAction}><input type="hidden" name="on" value="1" /><Button type="submit" variant="outline" confirm={poster.version ? "Yes, stop the old one" : undefined} disabled={!poster.ready}>{poster.version ? "Make a new one" : "Make a poster"}</Button></form>
                {poster.version ? <form action={posterAction}><input type="hidden" name="on" value="0" /><Button type="submit" variant="ghost" confirm="Yes, turn it off">Turn it off</Button></form> : null}
              </div>
            </div>
          ) : null}
        </Card>

        <Card title="Check someone in">
          <p className="text-sm text-muted">For members without a phone, or when the internet is down on theirs.</p>
          <form action="/admin/attendance" className="mt-3 flex gap-2">
            <input name="q" defaultValue={q} minLength={2} placeholder="Name or phone" aria-label="Find a member" className={cn(inputCls, "mt-0")} />
            <Button type="submit" variant="outline">Find</Button>
          </form>
          {q ? (
            found.length ? (
              <ul className="mt-3 divide-y divide-line">
                {found.map((m) => (
                  <li key={m.id} className="flex items-center gap-3 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{m.name || "—"}</p>
                      <p className="text-xs text-muted">{phoneDisplay(m.phone)}</p>
                    </div>
                    <PlanBadge plan={m.plan_name} end={m.renews_on} today={today} />
                    {inAlready.has(m.id) ? <span className="text-sm text-muted">In today</span> : (
                      <form action={markPresentAction}>
                        <input type="hidden" name="member_id" value={m.id} /><input type="hidden" name="name" value={m.name} />
                        <Button type="submit">Check in</Button>
                      </form>
                    )}
                  </li>
                ))}
              </ul>
            ) : <p className="mt-3 text-sm text-muted">No member matches that. {can(staff, "admin") ? <Link href="/admin/members/new" className="text-lime underline">Add them</Link> : "Ask an admin to add them."}</p>
          ) : null}
        </Card>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3">
        <Stat label="Checked in" value={rows.length} />
        <Stat label="By QR" value={scanned} sub={rows.length ? `${Math.round((scanned / rows.length) * 100)}% of visits` : undefined} />
        <Stat label="No running plan" value={needRenewal} sub="speak to them at the desk" />
      </div>

      <Card className="mt-5" title={isToday ? "In today" : `In on ${dayMonth(date)}`}>
        {rows.length ? (
          <ul className="divide-y divide-line">
            {rows.map((r) => (
              <li key={r.member_id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
                <span className="w-20 shrink-0 text-sm text-muted tabular-nums">{time(r.at)}</span>
                <div className="min-w-0 flex-1">
                  <Link href={`/admin/members/${r.member_id}`} className="font-semibold hover:underline">{r.name}</Link>
                  <p className="text-xs text-muted">{SOURCE_LABEL[r.source]}{r.marked_by ? ` by ${r.marked_by}` : ""}</p>
                </div>
                <PlanBadge plan={r.plan_name} end={r.renews_on} today={today} />
                {isToday ? <form action={undoPresentAction}><input type="hidden" name="member_id" value={r.member_id} /><SubmitButton confirm="Yes, remove" className="min-h-[44px] px-2 text-sm text-muted underline" aria-label={`Remove ${r.name}'s check-in`}>Undo</SubmitButton></form> : null}
              </li>
            ))}
          </ul>
        ) : <Empty>{isToday ? "Nobody has checked in yet today. Open the QR and the first scan will show here." : "No check-ins on this day."}</Empty>}
      </Card>
    </>
  );
}
