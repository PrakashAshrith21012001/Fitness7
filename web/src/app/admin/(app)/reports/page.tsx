import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { can, currentStaff } from "@/server/admin-auth";
import { istToday, plusDays } from "@/server/admin-data";
import { byHour, overTime, reportRows, tally } from "@/server/reports";
import { sourceLabel } from "@/server/crm";
import { dayMonthYear, inr, isIso, methodLabel } from "@/lib/billing";
import { Button, Card, Empty, inputCls, Stat } from "@/components/admin/ui";
import { Columns } from "@/components/admin/Bars";
import { MigrationNotice } from "@/components/admin/MigrationNotice";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Reports" };

/** Ranked list with a bar behind each number. */
function Ranked({ rows, money, empty }: { rows: { label: string; value: number; href?: string }[]; money?: boolean; empty: string }) {
  if (!rows.length) return <Empty>{empty}</Empty>;
  const top = rows[0].value || 1;
  return (
    <ul className="space-y-3">
      {rows.map((r, i) => (
        <li key={i}>
          <div className="flex justify-between gap-3 text-sm">{r.href ? <Link href={r.href} className="truncate font-semibold hover:underline">{r.label}</Link> : <span className="truncate font-semibold">{r.label}</span>}<span className="tabular-nums">{money ? inr(r.value) : r.value}</span></div>
          <div className="mt-1 h-1.5 rounded-full bg-surface-2" aria-hidden><div className="h-full rounded-full bg-[var(--p-accent)]" style={{ width: `${(r.value / top) * 100}%` }} /></div>
        </li>
      ))}
    </ul>
  );
}

/** /admin/reports — attendance, money, members, enquiries and ratings for any dates. */
export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ from?: string; to?: string }> }) {
  const sp = await searchParams;
  const { staff } = await currentStaff();
  if (!can(staff, "admin")) redirect("/admin");
  const today = istToday();
  const month = today.slice(0, 8) + "01";
  const lastEnd = plusDays(month, -1);
  const [y, m] = today.split("-").map(Number);
  const presets = [
    { label: "This month", from: month, to: today },
    { label: "Last month", from: lastEnd.slice(0, 8) + "01", to: lastEnd },
    { label: "Last 90 days", from: plusDays(today, -89), to: today },
    { label: "This financial year", from: `${m >= 4 ? y : y - 1}-04-01`, to: today },
  ];
  let from = isIso(sp.from ?? "") ? sp.from! : month;
  let to = isIso(sp.to ?? "") ? sp.to! : today;
  if (to > today) to = today;
  if (from > to) [from, to] = [to, from > today ? today : from];
  if (from < plusDays(to, -1096)) from = plusDays(to, -1096);

  const r = await reportRows(from, to);
  const visits = overTime(from, to, r.visits.map((v) => ({ date: v.date, value: 1 })));
  const money = overTime(from, to, r.payments.map((p) => ({ date: p.paid_on, value: p.amount_inr })));
  const people = new Map(r.visits.map((v) => [v.member_id, v.members?.name || "—"]));
  const openDays = new Set(r.visits.map((v) => v.date)).size;
  const taken = r.payments.reduce((s, p) => s + p.amount_inr, 0);
  const joinedLeads = r.leads.filter((l) => l.status === "joined").length;
  const stars = r.ratings.length ? r.ratings.reduce((s, x) => s + x.stars, 0) / r.ratings.length : null;
  const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "—");
  const csv = (kind: string) => <a href={`/admin/reports-export?kind=${kind}&from=${from}&to=${to}`} className="text-sm text-lime underline" aria-label={`Download ${kind} as a spreadsheet`}>Download</a>;
  const per = (u: string) => `per ${u}`;

  return (
    <>
      <header>
        <h1 className="font-display text-3xl font-bold">Reports</h1>
        <p className="mt-1 text-muted">{dayMonthYear(from)} to {dayMonthYear(to)}</p>
      </header>
      <div className="mt-5 flex flex-wrap items-end gap-2">
        {presets.map((p) => {
          const on = p.from === from && p.to === to;
          return <Link key={p.label} href={`/admin/reports?from=${p.from}&to=${p.to}`} aria-current={on ? "page" : undefined} className={cn("flex min-h-[44px] items-center rounded-full border px-4 text-sm font-semibold", on ? "border-green bg-green text-on-accent" : "border-line")}>{p.label}</Link>;
        })}
        <form action="/admin/reports" className="flex flex-wrap items-center gap-2">
          <input type="date" name="from" aria-label="From" defaultValue={from} max={today} style={{ width: "auto" }} className={cn(inputCls, "mt-0")} />
          <input type="date" name="to" aria-label="To" defaultValue={to} max={today} style={{ width: "auto" }} className={cn(inputCls, "mt-0")} />
          <Button type="submit" variant="outline">Show</Button>
        </form>
      </div>
      {!r.ready ? <MigrationNotice file="migration-007-attendance-crm.sql" what="session ratings and check-in methods can't be reported" /> : null}

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Collected" value={inr(taken)} sub={`${r.payments.length} payments`} />
        <Stat label="Visits" value={r.visits.length} sub={openDays ? `about ${Math.round(r.visits.length / openDays)} a day` : undefined} />
        <Stat label="New members" value={r.joiners.length} sub={`${r.running} plans running now`} />
        <Stat label="Renewed" value={pct(r.renewed, r.ended.length)} sub={`${r.renewed} of ${r.ended.length} plans that ended`} />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Card title={`Visits ${per(visits.unit)}`} action={csv("attendance")}><Columns bars={visits.bars} name="Visits" /></Card>
        <Card title={`Money collected ${per(money.unit)}`} action={csv("payments")}><Columns bars={money.bars} money name="Money collected" /></Card>
        <Card title="Busiest hours"><Columns bars={byHour(r.visits)} name="Visits by hour" /><p className="mt-3 text-sm text-muted">Counts QR and desk check-ins.</p></Card>
        <Card title="Most regular members"><Ranked empty="No visits in these dates." rows={tally(r.visits, (v) => v.member_id).slice(0, 8).map((t) => ({ label: people.get(t.label) ?? "—", value: t.value, href: `/admin/members/${t.label}` }))} /></Card>
        <Card title="Money by plan"><Ranked money empty="No payments in these dates." rows={tally(r.payments, (p) => p.memberships?.plan_name ?? "Other", (p) => p.amount_inr)} /></Card>
        <Card title="Money by method"><Ranked money empty="No payments in these dates." rows={tally(r.payments, (p) => methodLabel(p.method), (p) => p.amount_inr)} /></Card>
        <Card title="Enquiries" action={csv("enquiries")}>
          <p className="mb-4 text-sm"><b>{r.leads.length}</b> enquiries, <b>{joinedLeads}</b> joined ({pct(joinedLeads, r.leads.length)})</p>
          <Ranked empty="No enquiries in these dates." rows={tally(r.leads, (l) => sourceLabel(l.source))} />
        </Card>
        <Card title="Session ratings" action={csv("ratings")}>
          {stars === null ? <Empty>No ratings yet. Members are asked after they check in.</Empty> : (
            <>
              <p className="mb-4 text-sm"><b className="text-2xl">{stars.toFixed(1)}</b> out of 5, from {r.ratings.length} ratings</p>
              <Ranked empty="" rows={[5, 4, 3, 2, 1].map((n) => ({ label: `${n} star${n > 1 ? "s" : ""}`, value: r.ratings.filter((x) => x.stars === n).length })).filter((x) => x.value).sort((x, y) => y.value - x.value)} />
              {r.ratings.some((x) => x.note) ? <ul className="mt-5 space-y-2 border-t border-line pt-4 text-sm">{r.ratings.filter((x) => x.note).slice(0, 5).map((x) => <li key={x.member_id + x.date}>{x.note}<span className="text-muted"> · {x.members?.name || "—"}, {x.stars}/5</span></li>)}</ul> : null}
            </>
          )}
        </Card>
        <Card title="New members" action={csv("members")} className="lg:col-span-2">
          {r.joiners.length ? (
            <ul className="divide-y divide-line">{r.joiners.slice(-12).reverse().map((j) => <li key={j.id} className="flex justify-between gap-3 py-2.5"><Link href={`/admin/members/${j.id}`} className="font-semibold hover:underline">{j.name || "—"}</Link><span className="text-sm text-muted">{j.plan_name ?? "no plan yet"} · {dayMonthYear(j.joined_on)}</span></li>)}</ul>
          ) : <Empty>Nobody joined in these dates.</Empty>}
          {r.joiners.length > 12 ? <p className="mt-3 text-sm text-muted">Showing the latest 12 of {r.joiners.length}. Download for the full list.</p> : null}
        </Card>
      </div>
    </>
  );
}
