import "server-only";
import { admin, allRows } from "./supabase";
import { istToday, plusDays } from "./admin-data";
import { staffOnlyIds } from "./admin-data";
import { missing007, SOURCE_LABEL, type Source } from "./attendance";
import { sourceLabel } from "./crm";
import { methodLabel } from "@/lib/billing";

/** Everything on /admin/reports, for any date range. The CSV export reads the same rows, so the two always agree. */

export type Visit = { member_id: string; date: string; created_at: string; source?: Source; members: { name: string; phone: string | null; plan_name: string | null } | null };
export type Payment = { member_id: string; amount_inr: number; method: string; paid_on: string; receipt_no: string; members: { name: string; phone: string | null } | null; memberships: { plan_name: string } | null };
export type Joiner = { id: string; name: string; phone: string | null; joined_on: string; plan_name: string | null; renews_on: string | null };
export type Lead = { name: string; phone: string; source: string; status: string; interest: string | null; created_at: string };
export type Rating = { member_id: string; date: string; stars: number; effort: number | null; note: string | null; members: { name: string } | null };

const nextDay = (d: string) => plusDays(d, 1);
/** IST midnight as a timestamp, for columns that store a time */
const ist = (d: string) => `${d}T00:00:00+05:30`;

/** The rows themselves. `only` keeps a download from fetching the other four reports as well. */
export async function reportRows(from: string, to: string, only?: ExportKind) {
  const want = (k: ExportKind) => !only || only === k;
  const a = admin();
  const empty = { ready: false, visits: [] as Visit[], payments: [] as Payment[], joiners: [] as Joiner[], leads: [] as Lead[], ratings: [] as Rating[], ended: [] as { member_id: string; ends_on: string; starts_on: string }[], renewed: 0, running: 0 };
  if (!a) return empty;
  let ready = true;
  const optional = async <T,>(p: Promise<T[]>): Promise<T[]> => p.catch((e) => { if (missing007(e)) { ready = false; return []; } throw e; });
  const visitPage = (cols: string) => allRows<Visit>((x, y) => a.from("checkins").select(cols).gte("date", from).lte("date", to).order("date").order("member_id").range(x, y));
  const [visits, payments, joiners, leads, ratings, ended, run] = await Promise.all([
    !want("attendance") ? ([] as Visit[]) : visitPage("member_id, date, created_at, source, members(name, phone, plan_name)").catch((e) => { if (!missing007(e)) throw e; ready = false; return visitPage("member_id, date, created_at, members(name, phone, plan_name)"); }),
    !want("payments") ? ([] as Payment[]) : optional(allRows<Payment>((x, y) => a.from("payments").select("member_id, amount_inr, method, paid_on, receipt_no, members(name, phone), memberships(plan_name)").eq("voided", false).gte("paid_on", from).lte("paid_on", to).order("paid_on").order("receipt_no").range(x, y))),
    !want("members") ? ([] as Joiner[]) : allRows<Joiner>((x, y) => a.from("members").select("id, name, phone, joined_on, plan_name, renews_on").gte("joined_on", from).lte("joined_on", to).order("joined_on").order("id").range(x, y)),
    !want("enquiries") ? ([] as Lead[]) : allRows<Lead>((x, y) => a.from("leads").select("name, phone, source, status, interest, created_at").gte("created_at", ist(from)).lt("created_at", ist(nextDay(to))).order("created_at").order("id").range(x, y)),
    !want("ratings") ? ([] as Rating[]) : optional(allRows<Rating>((x, y) => a.from("session_feedback").select("member_id, date, stars, effort, note, members(name)").gte("date", from).lte("date", to).order("date", { ascending: false }).order("member_id").range(x, y))),
    only ? [] : optional(allRows<{ member_id: string; ends_on: string; starts_on: string }>((x, y) => a.from("memberships").select("member_id, starts_on, ends_on").eq("status", "active").gte("ends_on", from).lte("ends_on", to < istToday() ? to : plusDays(istToday(), -1)).order("ends_on").order("id").range(x, y))),
    a.from("members").select("id", { count: "exact", head: true }).gte("renews_on", istToday()),
  ]);
  let renewed = 0;
  if (ended.length) {
    const ids = [...new Set(ended.map((e) => e.member_id))];
    const later: { member_id: string; starts_on: string }[] = [];
    for (let i = 0; i < ids.length; i += 100) later.push(...(await allRows<{ member_id: string; starts_on: string }>((x, y) => a.from("memberships").select("member_id, starts_on").eq("status", "active").in("member_id", ids.slice(i, i + 100)).order("id").range(x, y))));
    renewed = ended.filter((e) => later.some((l) => l.member_id === e.member_id && l.starts_on > e.starts_on)).length;
  }
  const notMembers = await staffOnlyIds();
  return { ready, visits, payments, joiners: joiners.filter((j) => !notMembers.has(j.id)), leads, ratings, ended, renewed, running: run.count ?? 0 };
}

type Point = { date: string; value: number };
type Named = { label: string; value: number };
/** Everything the Reports page shows, already counted. */
export type GymReport = {
  visits: number; visitDays: Point[]; hours: Record<string, number>; regulars: { id: string; name: string; value: number }[];
  payments: number; taken: number; moneyDays: Point[]; plans: Named[]; methods: Named[];
  joined: number; joiners: Joiner[]; leads: number; leadsJoined: number; sources: Named[];
  ratings: number; stars: number | null; starCounts: Record<string, number>; notes: { id: string; date: string; name: string; stars: number; note: string }[];
  ended: number; renewed: number; running: number;
};

/** One trip when the database can count for us (migration-008); otherwise the rows are fetched and counted here. Same numbers either way. */
export async function gymReport(from: string, to: string): Promise<{ ready: boolean } & GymReport> {
  const { data, error } = (await admin()?.rpc("gym_report", { p_from: from, p_to: to, p_today: istToday() })) ?? { data: null, error: { message: "unconfigured" } };
  if (!error && data) return { ready: true, ...(data as GymReport) };
  const r = await reportRows(from, to);
  const count = <T,>(rows: T[], key: (x: T) => string, value: (x: T) => number = () => 1) => tally(rows, key, value);
  const days = (t: Named[]) => t.map((x) => ({ date: x.label, value: x.value })).sort((x, y) => x.date.localeCompare(y.date));
  const names = new Map(r.visits.map((v) => [v.member_id, v.members?.name ?? ""]));
  const obj = (t: Named[]) => Object.fromEntries(t.map((x) => [x.label, x.value]));
  return {
    ready: r.ready,
    visits: r.visits.length,
    visitDays: days(count(r.visits, (v) => v.date)),
    hours: obj(count(r.visits.filter((v) => v.source && v.source !== "app"), (v) => String(new Date(Date.parse(v.created_at) + 5.5 * 3_600_000).getUTCHours()))),
    regulars: count(r.visits, (v) => v.member_id).map((t) => ({ id: t.label, name: names.get(t.label) ?? "", value: t.value })).sort((x, y) => y.value - x.value || (x.name < y.name ? -1 : x.name > y.name ? 1 : x.id < y.id ? -1 : 1)).slice(0, 8),
    payments: r.payments.length,
    taken: r.payments.reduce((s, p) => s + p.amount_inr, 0),
    moneyDays: days(count(r.payments, (p) => p.paid_on, (p) => p.amount_inr)),
    plans: count(r.payments, (p) => p.memberships?.plan_name ?? "Other", (p) => p.amount_inr),
    methods: count(r.payments, (p) => p.method, (p) => p.amount_inr),
    joined: r.joiners.length,
    joiners: [...r.joiners].sort((x, y) => y.joined_on.localeCompare(x.joined_on) || x.id.localeCompare(y.id)).slice(0, 12),
    leads: r.leads.length,
    leadsJoined: r.leads.filter((l) => l.status === "joined").length,
    sources: count(r.leads, (l) => l.source),
    ratings: r.ratings.length,
    stars: r.ratings.length ? r.ratings.reduce((s, x) => s + x.stars, 0) / r.ratings.length : null,
    starCounts: obj(count(r.ratings, (x) => String(x.stars))),
    notes: r.ratings.filter((x) => x.note).slice(0, 5).map((x) => ({ id: x.member_id, date: x.date, name: x.members?.name ?? "", stars: x.stars, note: x.note! })),
    ended: r.ended.length,
    renewed: r.renewed,
    running: r.running,
  };
}

export type Bar = { label: string; full: string; value: number };
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const short = (d: string) => `${Number(d.slice(8))} ${MON[Number(d.slice(5, 7)) - 1]}`;

/** One bar a day up to 5 weeks, one a week up to 6 months, then one a month. */
export function overTime(from: string, to: string, items: { date: string; value: number }[]): { unit: "day" | "week" | "month"; bars: Bar[] } {
  const span = Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000) + 1;
  const unit = span <= 35 ? "day" : span <= 190 ? "week" : "month";
  const keyOf = (d: string) => (unit === "day" ? d : unit === "month" ? d.slice(0, 7) : plusDays(from, Math.floor((Date.parse(d) - Date.parse(from)) / 86_400_000 / 7) * 7));
  const sums = new Map<string, number>();
  for (let d = from; d <= to; d = plusDays(d, 1)) sums.set(keyOf(d), 0);
  for (const i of items) sums.set(keyOf(i.date), (sums.get(keyOf(i.date)) ?? 0) + i.value);
  return {
    unit,
    bars: [...sums].map(([k, value]) => {
      if (unit === "month") return { label: MON[Number(k.slice(5)) - 1], full: `${MON[Number(k.slice(5)) - 1]} ${k.slice(0, 4)}`, value };
      const end = plusDays(k, 6) > to ? to : plusDays(k, 6);
      return { label: short(k), full: unit === "day" ? short(k) : `${short(k)} to ${short(end)}`, value };
    }),
  };
}

export function tally<T>(rows: T[], key: (r: T) => string, value: (r: T) => number = () => 1): { label: string; value: number }[] {
  const m = new Map<string, number>();
  for (const r of rows) m.set(key(r), (m.get(key(r)) ?? 0) + value(r));
  return [...m].map(([label, v]) => ({ label, value: v })).sort((x, y) => y.value - x.value);
}

/** Visits by hour of the day in IST. Older app check-ins without a scan are left out: their time is when the phone synced. */
export function byHour(hours: Record<string, number>): Bar[] {
  const name = (n: number) => `${n % 12 === 0 ? 12 : n % 12} ${n < 12 ? "am" : "pm"}`;
  return Array.from({ length: 24 }, (_, i) => ({ label: name(i), full: `${name(i)} to ${name((i + 1) % 24)}`, value: Number(hours[i] ?? 0) })).slice(4, 23);
}

/* ---------------- CSV ---------------- */

export const EXPORTS = ["attendance", "payments", "members", "enquiries", "ratings"] as const;
export type ExportKind = (typeof EXPORTS)[number];
const at = (iso: string) => new Date(iso).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" });

export async function reportCsv(kind: ExportKind, from: string, to: string): Promise<string> {
  const r = await reportRows(from, to, kind);
  const table: unknown[][] = {
    attendance: () => [["Date", "Time", "Member", "Phone", "Plan", "How"], ...r.visits.map((v) => [v.date, at(v.created_at), v.members?.name, v.members?.phone, v.members?.plan_name, SOURCE_LABEL[v.source ?? "app"]])],
    payments: () => [["Receipt", "Paid on", "Member", "Phone", "Plan", "Method", "Amount (INR)"], ...r.payments.map((p) => [p.receipt_no, p.paid_on, p.members?.name, p.members?.phone, p.memberships?.plan_name, methodLabel(p.method), p.amount_inr])],
    members: () => [["Joined", "Name", "Phone", "Plan", "Valid till"], ...r.joiners.map((m) => [m.joined_on, m.name, m.phone, m.plan_name, m.renews_on])],
    enquiries: () => [["Date", "Name", "Phone", "Source", "Interested in", "Status"], ...r.leads.map((l) => [new Date(Date.parse(l.created_at) + 5.5 * 3_600_000).toISOString().slice(0, 10), l.name, l.phone, sourceLabel(l.source), l.interest, l.status])],
    ratings: () => [["Date", "Member", "Stars", "Effort (1-10)", "Note"], ...r.ratings.map((x) => [x.date, x.members?.name, x.stars, x.effort, x.note])],
  }[kind]();
  // A leading = + - @ would run as a formula in Excel; names and notes are typed by the public.
  const cell = (v: unknown) => {
    let s = String(v ?? "");
    if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return "\uFEFF" + table.map((row) => row.map(cell).join(",")).join("\r\n");
}
