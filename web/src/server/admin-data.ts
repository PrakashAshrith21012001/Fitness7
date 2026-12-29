import "server-only";
import type { AdminMemberSummary, AnnouncementRow, MemberNoteRow, MemberRow, StaffRow, TrekRow } from "@f7/content";
import { admin, allRows } from "./supabase";
import { memo } from "./memo";
import { likeText, phoneDigits } from "@/lib/search";
import { reservedCounts } from "./treks";
import { estimateInr } from "./owner";

/** All reads for /admin. Every function tolerates a missing Supabase (returns empty) so the pages still render. */

export const istToday = () => new Date(Date.now() + 5.5 * 3_600_000).toISOString().slice(0, 10);
export const plusDays = (iso: string, n: number) => {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

type Row = Record<string, unknown>;

/**
 * Making a staff login also makes a blank member row (a database trigger does
 * it for every new account). These people aren't members, so lists and counts
 * leave them out, unless they've been given a phone number or a plan.
 */
export const staffOnlyIds = () => memo("staff-only", 300, loadStaffOnlyIds);
async function loadStaffOnlyIds(): Promise<Set<string>> {
  const a = admin();
  if (!a) return new Set();
  const { data: s } = await a.from("staff").select("user_id");
  const ids = ((s ?? []) as { user_id: string }[]).map((x) => x.user_id);
  if (!ids.length) return new Set();
  const { data } = await a.from("members").select("id").in("id", ids).is("phone", null).is("plan_id", null);
  return new Set(((data ?? []) as { id: string }[]).map((x) => x.id));
}

/* ---------------- overview ---------------- */

/** Different members who came since a date: counted in the database (migration-008), or here if it isn't there yet. */
async function activeSince(date: string): Promise<number> {
  const a = admin();
  if (!a) return 0;
  const { data, error } = await a.rpc("active_members", { p_since: date });
  if (!error) return Number(data);
  const rows = await allRows<{ member_id: string }>((x, y) => a.from("checkins").select("member_id").gte("date", date).order("date").order("member_id").range(x, y)).catch(() => []);
  return new Set(rows.map((r) => r.member_id)).size;
}

export async function overview() {
  const a = admin();
  const today = istToday();
  const weekEnd = plusDays(today, 7);
  const monthStart = today.slice(0, 8) + "01";
  const empty = { today, checkins: [] as Row[], expiring: [] as Row[], newLeads: 0, members: 0, active30: 0, usage: { text: 0, photo: 0, inr: 0 }, upcoming: [] as (TrekRow & { reserved: number })[], announcements: [] as AnnouncementRow[] };
  if (!a) return empty;
  const [ck, ex, nl, mc, ac, us, tk, an, counts, notMembers] = await Promise.all([
    a.from("checkins").select("created_at, members(name, phone, plan_name)").eq("date", today).order("created_at"),
    a.from("members").select("id, name, phone, plan_name, renews_on").gte("renews_on", today).lte("renews_on", weekEnd).order("renews_on"),
    a.from("leads").select("*", { count: "exact", head: true }).eq("status", "new"),
    a.from("members").select("*", { count: "exact", head: true }),
    activeSince(plusDays(today, -30)),
    a.from("api_usage").select("kind, count, input_tokens, output_tokens").gte("date", monthStart),
    a.from("treks").select("*").gte("date", today).neq("status", "cancelled").order("date").limit(4),
    a.from("announcements").select("*").lte("starts_on", today).gte("ends_on", today).order("starts_on", { ascending: false }),
    reservedCounts(),
    staffOnlyIds(),
  ]);
  const usage = { text: 0, photo: 0, inr: 0 };
  for (const u of (us.data ?? []) as Row[]) {
    const kind = u.kind === "food_photo" ? "food_photo" : "food_text";
    if (kind === "food_photo") usage.photo += Number(u.count ?? 0);
    else usage.text += Number(u.count ?? 0);
    usage.inr += estimateInr(kind, Number(u.input_tokens ?? 0), Number(u.output_tokens ?? 0));
  }
  return {
    today,
    checkins: (ck.data as Row[]) ?? [],
    expiring: (ex.data as Row[]) ?? [],
    newLeads: nl.count ?? 0,
    members: Math.max(0, (mc.count ?? 0) - notMembers.size),
    active30: ac,
    usage,
    upcoming: ((tk.data as TrekRow[]) ?? []).map((t) => ({ ...t, reserved: counts[t.id] ?? 0 })),
    announcements: (an.data as AnnouncementRow[]) ?? [],
  };
}

/* ---------------- treks ---------------- */

export async function listTreks(): Promise<(TrekRow & { reserved: number })[]> {
  const a = admin();
  if (!a) return [];
  const [{ data }, counts] = await Promise.all([a.from("treks").select("*").order("date", { ascending: false }), reservedCounts()]);
  return ((data as TrekRow[]) ?? []).map((t) => ({ ...t, reserved: counts[t.id] ?? 0 }));
}

export type Reservation = { member_id: string; trek_id: string; status: "held" | "confirmed" | "cancelled"; note: string | null; created_at: string; members: { name: string; phone: string | null; plan_name: string | null } | null };

export async function getTrek(id: string): Promise<{ trek: TrekRow | null; reservations: Reservation[] }> {
  const a = admin();
  if (!a) return { trek: null, reservations: [] };
  const [t, r] = await Promise.all([
    a.from("treks").select("*").eq("id", id).maybeSingle(),
    a.from("trek_reservations").select("member_id, trek_id, status, note, created_at, members(name, phone, plan_name)").eq("trek_id", id).order("created_at"),
  ]);
  return { trek: (t.data as TrekRow | null) ?? null, reservations: ((r.data ?? []) as unknown as Reservation[]) };
}

/* ---------------- members ---------------- */

export type MemberFilter = "all" | "expiring" | "inactive" | "noplan" | "new";

export const MEMBER_LIMIT = 300;

export async function listMembers(q: string, filter: MemberFilter): Promise<AdminMemberSummary[]> {
  const a = admin();
  if (!a) return [];
  const today = istToday();
  const away = plusDays(today, -14);
  let query = a.from("admin_member_summary").select("*").order("last_checkin", { ascending: false, nullsFirst: false }).order("name").limit(MEMBER_LIMIT);
  const s = likeText(q);
  const digits = phoneDigits(q);
  if (s) query = query.or([`name.ilike.%${s}%`, `email.ilike.%${s}%`, ...(digits ? [`phone.ilike.%${digits}%`] : [])].join(","));
  if (filter === "expiring") query = query.gte("renews_on", today).lte("renews_on", plusDays(today, 7));
  if (filter === "noplan") query = query.is("plan_id", null);
  if (filter === "new") query = query.gte("joined_on", away);
  // a plan that's still running, no visit in 14 days, and not someone who has only just joined
  if (filter === "inactive") query = query.gte("renews_on", today).lte("joined_on", away).or(`last_checkin.is.null,last_checkin.lt.${away}`);
  const [{ data, error }, notMembers] = await Promise.all([query, staffOnlyIds()]);
  if (error) throw error;
  return ((data as AdminMemberSummary[]) ?? []).filter((m) => !notMembers.has(m.id));
}

export async function getMemberProfile(id: string) {
  const a = admin();
  if (!a) return null;
  const since90 = plusDays(istToday(), -90);
  const since14 = plusDays(istToday(), -14);
  const [m, ck, w, f, wa, ac, r, n] = await Promise.all([
    a.from("members").select("*").eq("id", id).maybeSingle(),
    a.from("checkins").select("date").eq("member_id", id).gte("date", since90).order("date"),
    a.from("weights").select("date, kg").eq("member_id", id).order("date").limit(30),
    a.from("food_logs").select("date, kcal, protein_g, meal").eq("member_id", id).is("deleted_at", null).gte("date", since14),
    a.from("water_logs").select("date, ml").eq("member_id", id).gte("date", since14),
    a.from("activity_logs").select("date, name, minutes, kcal").eq("member_id", id).is("deleted_at", null).gte("date", since14),
    a.from("trek_reservations").select("trek_id, status, created_at").eq("member_id", id).order("created_at", { ascending: false }),
    a.from("member_notes").select("*").eq("member_id", id).order("created_at", { ascending: false }).limit(50),
  ]);
  if (!m.data) return null;
  return {
    member: m.data as MemberRow,
    checkins: ((ck.data ?? []) as { date: string }[]).map((x) => x.date),
    weights: ((w.data ?? []) as { date: string; kg: number }[]).map((x) => ({ date: x.date, kg: Number(x.kg) })),
    food: (f.data ?? []) as { date: string; kcal: number; protein_g: number; meal: string }[],
    water: (wa.data ?? []) as { date: string; ml: number }[],
    activity: (ac.data ?? []) as { date: string; name: string; minutes: number; kcal: number }[],
    reservations: (r.data ?? []) as { trek_id: string; status: string; created_at: string }[],
    notes: (n.data ?? []) as MemberNoteRow[],
  };
}

/* ---------------- announcements / staff ---------------- */

export async function listAnnouncements(): Promise<AnnouncementRow[]> {
  const a = admin();
  if (!a) return [];
  const { data } = await a.from("announcements").select("*").order("starts_on", { ascending: false }).limit(100);
  return (data as AnnouncementRow[]) ?? [];
}

export async function listStaff(): Promise<StaffRow[]> {
  const a = admin();
  if (!a) return [];
  const { data } = await a.from("staff").select("*").order("created_at");
  return (data as StaffRow[]) ?? [];
}
