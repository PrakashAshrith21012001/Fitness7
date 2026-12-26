import "server-only";
import { admin } from "./supabase";
import { istToday, plusDays } from "./admin-data";
import { missing007, SOURCE_LABEL, type Source } from "./attendance";
import { sourceLabel } from "./crm";
import { methodLabel } from "@/lib/billing";

/** Everything on /admin/reports, for any date range. The CSV export reads the same rows, so the two always agree. */

type Page = { data: unknown[] | null; error: { code?: string; message?: string } | null };

/** Supabase returns at most 1,000 rows a call; keep asking until a page comes back short. */
async function all<T>(page: (from: number, to: number) => PromiseLike<Page>): Promise<T[]> {
  const out: T[] = [];
  for (let i = 0; i < 50; i++) {
    const { data, error } = await page(i * 1000, i * 1000 + 999);
    if (error) throw error;
    out.push(...((data ?? []) as T[]));
    if ((data ?? []).length < 1000) break;
  }
  return out;
}

export type Visit = { member_id: string; date: string; created_at: string; source?: Source; members: { name: string; phone: string | null; plan_name: string | null } | null };
export type Payment = { member_id: string; amount_inr: number; method: string; paid_on: string; receipt_no: string; members: { name: string; phone: string | null } | null; memberships: { plan_name: string } | null };
export type Joiner = { id: string; name: string; phone: string | null; joined_on: string; plan_name: string | null; renews_on: string | null };
export type Lead = { name: string; phone: string; source: string; status: string; interest: string | null; created_at: string };
export type Rating = { member_id: string; date: string; stars: number; effort: number | null; note: string | null; members: { name: string } | null };

const nextDay = (d: string) => plusDays(d, 1);
/** IST midnight as a timestamp, for columns that store a time */
const ist = (d: string) => `${d}T00:00:00+05:30`;

export async function reportRows(from: string, to: string) {
  const a = admin();
  const empty = { ready: false, visits: [] as Visit[], payments: [] as Payment[], joiners: [] as Joiner[], leads: [] as Lead[], ratings: [] as Rating[], ended: [] as { member_id: string; ends_on: string; starts_on: string }[], renewed: 0, running: 0 };
  if (!a) return empty;
  let ready = true;
  const optional = async <T,>(p: Promise<T[]>): Promise<T[]> => p.catch((e) => { if (missing007(e)) { ready = false; return []; } throw e; });
  const visitPage = (cols: string) => all<Visit>((x, y) => a.from("checkins").select(cols).gte("date", from).lte("date", to).order("date").order("member_id").range(x, y));
  const [visits, payments, joiners, leads, ratings, ended, run] = await Promise.all([
    visitPage("member_id, date, created_at, source, members(name, phone, plan_name)").catch((e) => { if (!missing007(e)) throw e; ready = false; return visitPage("member_id, date, created_at, members(name, phone, plan_name)"); }),
    optional(all<Payment>((x, y) => a.from("payments").select("member_id, amount_inr, method, paid_on, receipt_no, members(name, phone), memberships(plan_name)").eq("voided", false).gte("paid_on", from).lte("paid_on", to).order("paid_on").order("receipt_no").range(x, y))),
    all<Joiner>((x, y) => a.from("members").select("id, name, phone, joined_on, plan_name, renews_on").gte("joined_on", from).lte("joined_on", to).order("joined_on").order("id").range(x, y)),
    all<Lead>((x, y) => a.from("leads").select("name, phone, source, status, interest, created_at").gte("created_at", ist(from)).lt("created_at", ist(nextDay(to))).order("created_at").order("id").range(x, y)),
    optional(all<Rating>((x, y) => a.from("session_feedback").select("member_id, date, stars, effort, note, members(name)").gte("date", from).lte("date", to).order("date", { ascending: false }).order("member_id").range(x, y))),
    optional(all<{ member_id: string; ends_on: string; starts_on: string }>((x, y) => a.from("memberships").select("member_id, starts_on, ends_on").eq("status", "active").gte("ends_on", from).lte("ends_on", to < istToday() ? to : plusDays(istToday(), -1)).order("ends_on").order("id").range(x, y))),
    a.from("members").select("id", { count: "exact", head: true }).gte("renews_on", istToday()),
  ]);
  let renewed = 0;
  if (ended.length) {
    const ids = [...new Set(ended.map((e) => e.member_id))];
    const later: { member_id: string; starts_on: string }[] = [];
    for (let i = 0; i < ids.length; i += 100) later.push(...(await all<{ member_id: string; starts_on: string }>((x, y) => a.from("memberships").select("member_id, starts_on").eq("status", "active").in("member_id", ids.slice(i, i + 100)).order("id").range(x, y))));
    renewed = ended.filter((e) => later.some((l) => l.member_id === e.member_id && l.starts_on > e.starts_on)).length;
  }
  return { ready, visits, payments, joiners, leads, ratings, ended, renewed, running: run.count ?? 0 };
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
export function byHour(visits: Visit[]): Bar[] {
  const h = Array.from({ length: 24 }, () => 0);
  for (const v of visits) if (v.source && v.source !== "app") h[new Date(Date.parse(v.created_at) + 5.5 * 3_600_000).getUTCHours()]++;
  const name = (n: number) => `${n % 12 === 0 ? 12 : n % 12} ${n < 12 ? "am" : "pm"}`;
  return h.map((value, i) => ({ label: name(i), full: `${name(i)} to ${name((i + 1) % 24)}`, value })).slice(4, 23);
}

/* ---------------- CSV ---------------- */

export const EXPORTS = ["attendance", "payments", "members", "enquiries", "ratings"] as const;
export type ExportKind = (typeof EXPORTS)[number];
const at = (iso: string) => new Date(iso).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" });

export async function reportCsv(kind: ExportKind, from: string, to: string): Promise<string> {
  const r = await reportRows(from, to);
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
