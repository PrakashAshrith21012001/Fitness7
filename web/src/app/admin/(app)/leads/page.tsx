import { PhoneInput } from "@/components/PhoneInput";
import Link from "next/link";
import type { Metadata } from "next";
import type { LeadStatus } from "@f7/content";
import { istToday, plusDays } from "@/server/admin-data";
import { can, currentStaff } from "@/server/admin-auth";
import { crmLeads, LEAD_SOURCES, sourceLabel, STATUS_LABEL, type CrmLead } from "@/server/crm";
import { addLeadAction, saveLeadAction } from "@/app/admin/attendance-actions";
import { dayMonth, normalizePhone, phoneDisplay } from "@/lib/billing";
import { Badge, Button, Card, Empty, Field, Flash, inputCls } from "@/components/admin/ui";
import { ShowAll } from "@/components/admin/ShowAll";
import { MigrationNotice } from "@/components/admin/MigrationNotice";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Enquiries" };

const TONE = { new: "amber", contacted: "muted", joined: "lime", lost: "red" } as const;
const LABEL = STATUS_LABEL as Record<LeadStatus, string>;
const KIND: Record<string, string> = { call: "Called", whatsapp: "WhatsApp", visit: "Visited", note: "Note", status: "Status" };
type View = "due" | "all" | LeadStatus;

/** /admin/leads — everyone who asked about joining, and who to call today. */
export default async function LeadsAdmin({ searchParams }: { searchParams: Promise<{ all?: string; status?: string; ok?: string; error?: string }> }) {
  const sp = await searchParams;
  const [{ ready, leads }, { staff }] = await Promise.all([crmLeads(), currentStaff()]);
  const editor = can(staff, "admin");
  const today = istToday();
  const due = (l: CrmLead) => l.status === "new" || (l.status === "contacted" && !!l.follow_up_on && l.follow_up_on <= today);
  const views: { id: View; label: string; rows: CrmLead[] }[] = [
    { id: "due", label: "To call today", rows: leads.filter(due).sort((a, b) => (a.follow_up_on ?? a.created_at).localeCompare(b.follow_up_on ?? b.created_at)) },
    ...(["new", "contacted", "joined", "lost"] as const).map((s) => ({ id: s, label: LABEL[s], rows: leads.filter((l) => l.status === s) })),
    { id: "all", label: "Everyone", rows: leads },
  ];
  const view = views.find((v) => v.id === sp.status) ?? views[0];
  const ret = `/admin/leads?status=${view.id}`;
  const shown = sp.all ? view.rows : view.rows.slice(0, 30);

  return (
    <>
      <header>
        <h1 className="font-display text-3xl font-bold">Enquiries</h1>
        <p className="mt-1 text-sm text-muted">Everyone who asked about joining, from the website, the app or the desk.</p>
      </header>
      <div className="mt-4"><Flash ok={sp.ok} error={sp.error} /></div>
      {!ready ? <MigrationNotice file="migration-007-attendance-crm.sql" what="follow-up dates and contact history can't be saved" /> : null}

      <details className="mt-4 rounded-2xl border border-line bg-surface p-5">
        <summary className="cursor-pointer font-bold">Add an enquiry</summary>
        <form action={addLeadAction} className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Name"><input name="name" required minLength={2} maxLength={60} className={inputCls} /></Field>
          <Field label="Mobile number"><PhoneInput name="phone" required autoComplete="off" placeholder="98765 43210" className={inputCls} /></Field>
          <Field label="How they found us"><select name="source" defaultValue="walkin" className={inputCls}>{LEAD_SOURCES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></Field>
          <Field label="Interested in"><input name="interest" maxLength={60} placeholder="Weight loss, ladies’ hour…" className={inputCls} /></Field>
          <Field label="Follow up on"><input name="follow_up_on" type="date" min={today} defaultValue={plusDays(today, 1)} className={inputCls} /></Field>
          <div className="flex items-end"><Button type="submit">Add enquiry</Button></div>
        </form>
      </details>

      <nav className="mt-5 flex flex-wrap gap-2" aria-label="Filter enquiries">
        {views.map((v) => (
          <Link key={v.id} href={`/admin/leads?status=${v.id}`} aria-current={v.id === view.id ? "page" : undefined} className={cn("flex min-h-[44px] items-center gap-2 rounded-full border px-4 text-sm font-semibold", v.id === view.id ? "border-green bg-green text-on-accent" : "border-line hover:border-lime/50")}>
            {v.label} <span className="tabular-nums opacity-70">{v.rows.length}</span>
          </Link>
        ))}
      </nav>

      <div className="mt-5 space-y-3">
        {view.rows.length ? shown.map((l) => <LeadCard key={l.id} l={l} ret={ret} today={today} ready={ready} editor={editor} />) : <Card><Empty>{view.id === "due" ? "Nobody to call today." : "Nothing here yet."}</Empty></Card>}
        <ShowAll shown={shown.length} total={view.rows.length} href={`${ret}&all=1`} />
      </div>
    </>
  );
}

function LeadCard({ l, ret, today, ready, editor }: { l: CrmLead; ret: string; today: string; ready: boolean; editor: boolean }) {
  const wa = normalizePhone(l.phone) ?? l.phone.replace(/\D/g, "");
  const late = !!l.follow_up_on && l.follow_up_on < today;
  const act = "inline-flex min-h-[44px] items-center rounded-full border border-line px-4 text-sm font-bold";
  return (
    <article className="rounded-2xl border border-line bg-surface p-5">
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-bold">{l.name}</h2>
          <p className="text-sm text-muted">{phoneDisplay(l.phone)} · {sourceLabel(l.source)}, {dayMonth(l.created_at.slice(0, 10))}</p>
          {l.interest ? <p className="mt-1 text-sm">Interested in {l.interest}</p> : null}
          {l.message ? <p className="mt-1 text-sm text-muted">{l.message}</p> : null}
        </div>
        <div className="text-right">
          <Badge tone={TONE[l.status]}>{LABEL[l.status]}</Badge>
          {l.follow_up_on ? <p className={cn("mt-1 text-sm", late ? "tone-red font-semibold" : "text-muted")}>{late ? "Was due" : "Follow up"} {l.follow_up_on === today ? "today" : dayMonth(l.follow_up_on)}</p> : null}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <a href={`tel:+${wa}`} className={act}>Call</a>
        <a href={`https://wa.me/${wa}?text=${encodeURIComponent(`Hi ${l.name.split(" ")[0]}, this is Fitness 7. Thanks for getting in touch! When would you like to come in for a free session?`)}`} target="_blank" rel="noreferrer" className={act}>WhatsApp</a>
        {editor && l.status !== "joined" ? <Link href={`/admin/members/new?name=${encodeURIComponent(l.name)}&phone=${encodeURIComponent(l.phone)}`} className={act}>Make a member</Link> : null}
      </div>
      <details className="mt-3 border-t border-line pt-3" open={l.status === "new"}>
        <summary className="cursor-pointer text-sm font-semibold">Update{l.events.length ? ` and history (${l.events.length})` : ""}</summary>
        <form action={saveLeadAction} className="mt-3 grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_2fr_auto]">
          <input type="hidden" name="id" value={l.id} /><input type="hidden" name="return" value={ret} />
          <Field label="Status"><select name="status" defaultValue={l.status === "new" ? "contacted" : l.status} className={inputCls}>{(Object.keys(LABEL) as LeadStatus[]).map((s) => <option key={s} value={s}>{LABEL[s]}</option>)}</select></Field>
          <Field label="Next follow-up"><input name="follow_up_on" type="date" min={today} defaultValue={l.follow_up_on && l.follow_up_on >= today ? l.follow_up_on : ""} disabled={!ready} className={inputCls} /></Field>
          <Field label="What happened"><select name="kind" defaultValue="call" disabled={!ready} className={inputCls}><option value="call">Called</option><option value="whatsapp">WhatsApp</option><option value="visit">Visited</option><option value="note">Note</option></select></Field>
          <Field label="Note"><input name="note" maxLength={500} disabled={!ready} placeholder="Coming Saturday for a trial" className={inputCls} /></Field>
          <Button type="submit">Save</Button>
        </form>
        {l.note ? <p className="mt-3 text-sm text-muted">Earlier note: {l.note}</p> : null}
        {l.events.length ? (
          <ol className="mt-4 space-y-2 text-sm">
            {l.events.map((e) => <li key={e.id}><span className="font-semibold">{KIND[e.kind] ?? e.kind}</span> {e.body}<span className="text-muted"> · {e.by_name}, {dayMonth(e.created_at.slice(0, 10))}</span></li>)}
          </ol>
        ) : null}
      </details>
    </article>
  );
}
