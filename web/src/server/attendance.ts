import "server-only";
import { admin } from "./supabase";
import { istToday, plusDays, staffOnlyIds } from "./admin-data";
import { forget, memo } from "./memo";
import { likeText, phoneDigits } from "@/lib/search";
import { normalizePhone } from "@/lib/billing";
import { issuePass, posterToken, readMember, readPass, readScan, screenToken, signMember, type ScanSource } from "@/lib/qr";

/**
 * QR attendance. A member proves they're at the gym by scanning the QR on the
 * desk screen (or the wall poster); the desk can also mark someone by hand.
 * Reads tolerate a database without migration-007 (`ready: false`).
 */

export type Source = ScanSource | "desk" | "app";
export const SOURCE_LABEL: Record<Source, string> = { screen: "Desk screen", poster: "Wall poster", desk: "Marked at desk", app: "App (no scan)" };

const secret = () => (process.env.ATTENDANCE_SECRET || process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
const SITE = () => (process.env.NEXT_PUBLIC_SITE_URL ?? "https://fitness7gym.in").replace(/\/$/, "");
/** Missing table or column → migration-007 hasn't been run. */
export const missing007 = (e: { code?: string; message?: string } | null | undefined) => !!e && (["42P01", "42703", "PGRST205", "PGRST204", "PGRST200"].includes(e.code ?? "") || /does not exist|schema cache/i.test(e.message ?? ""));

/* ---------------- the QR ---------------- */

export const posterVersion = () => memo("poster", 60, loadPoster);
async function loadPoster(): Promise<{ ready: boolean; version: number | null; madeOn: string | null }> {
  const a = admin();
  if (!a) return { ready: false, version: null, madeOn: null };
  const { data, error } = await a.from("gym_settings").select("value, updated_at").eq("key", "attendance_poster").maybeSingle();
  if (error) return { ready: false, version: null, madeOn: null };
  const v = data as { value: { version?: number; on?: boolean }; updated_at: string } | null;
  return { ready: true, version: v?.value.on && v.value.version ? v.value.version : null, madeOn: v?.updated_at ?? null };
}

export async function setPoster(on: boolean): Promise<{ ok: boolean; error?: string }> {
  const a = admin();
  if (!a) return { ok: false, error: "Supabase isn't configured." };
  const { data, error: readError } = await a.from("gym_settings").select("value").eq("key", "attendance_poster").maybeSingle();
  if (readError) return { ok: false, error: missing007(readError) ? "Run migration-007 in Supabase first." : readError.message };
  const last = (data as { value: { version?: number } } | null)?.value.version ?? 0;
  const { error } = await a.from("gym_settings").upsert({ key: "attendance_poster", value: { version: on ? last + 1 : last, on }, updated_at: new Date().toISOString() }, { onConflict: "key" });
  forget("poster");
  return error ? { ok: false, error: error.message } : { ok: true };
}

export const screenUrl = () => {
  const { token, expiresIn } = screenToken(secret());
  return { url: `${SITE()}/in/${token}`, expiresIn };
};
export const posterUrl = (version: number) => `${SITE()}/in/${posterToken(version, secret())}`;

/** Is this scanned code good right now? Returns a 10-minute pass to finish checking in. */
export async function openScan(token: string): Promise<{ ok: true; pass: string } | { ok: false; reason: "bad" | "expired" }> {
  const version = token.startsWith("p") ? (await posterVersion()).version : null;
  const r = readScan(token, secret(), version);
  return r.ok ? { ok: true, pass: issuePass(r.source, secret()) } : r;
}

/* ---------------- checking in ---------------- */

type Who = { id: string; name: string };

export async function memberByPhone(raw: string): Promise<Who | null> {
  const a = admin();
  const p = normalizePhone(raw);
  if (!a || !p) return null;
  const { data } = await a.from("members").select("id, name").or(`phone.eq.${p},phone.eq.+${p},phone.eq.${p.slice(2)}`).limit(1);
  return ((data ?? [])[0] as Who | undefined) ?? null;
}
export async function memberById(id: string): Promise<Who | null> {
  const a = admin();
  if (!a) return null;
  const { data } = await a.from("members").select("id, name").eq("id", id).maybeSingle();
  return (data as Who | null) ?? null;
}

export async function markPresent(memberId: string, source: Source, markedBy?: string): Promise<{ ok: true; already: boolean } | { ok: false; error: string }> {
  const a = admin();
  if (!a) return { ok: false, error: "Attendance isn't connected on this server yet." };
  const row = { member_id: memberId, date: istToday() };
  let { error } = await a.from("checkins").insert({ ...row, source, marked_by: markedBy ?? null });
  if (missing007(error)) ({ error } = await a.from("checkins").insert(row)); // before migration-007: still count the visit
  if (!error) return { ok: true, already: false };
  if (error.code === "23505") return { ok: true, already: true }; // one check-in a day
  return { ok: false, error: "Couldn't save that. Please try again." };
}

export async function undoPresent(memberId: string): Promise<{ ok: boolean; error?: string }> {
  const a = admin();
  if (!a) return { ok: false, error: "Attendance isn't connected on this server yet." };
  const { error } = await a.from("checkins").delete().eq("member_id", memberId).eq("date", istToday());
  return error ? { ok: false, error: "Couldn't remove that check-in. Please try again." } : { ok: true };
}

export const issueMe = (memberId: string) => signMember("me", memberId, "1", secret());
export const readMe = (cookie: string | undefined) => readMember("me", cookie, secret())?.memberId ?? null;

/** Wrong numbers tried per scan, so a pass can't be used to look up who trains here. */
const misses = new Map<string, number>();
const MAX_MISSES = 5;

export type CheckinResult =
  | { ok: true; already: boolean; name: string; memberId: string; visits: number; todayCount: number; ratingKey: string }
  | { ok: false; status: number; error: string };

/** The whole check-in: a scan (or the pass it was swapped for) + who you are. */
export async function checkInWithScan(input: { token?: string; pass?: string; phone?: string; memberId?: string }): Promise<CheckinResult> {
  if (!admin()) return { ok: false, status: 503, error: "Attendance isn't connected on this server yet." };
  let pass = input.pass ? readPass(input.pass, secret()) : null;
  if (!pass && input.token) {
    const s = await openScan(input.token);
    if (!s.ok) return { ok: false, status: 410, error: s.reason === "expired" ? "That code has changed. Scan the one on the screen now." : "That isn't the gym's check-in QR." };
    pass = readPass(s.pass, secret());
  }
  if (!pass) return { ok: false, status: 410, error: "This scan has timed out. Scan the QR again." };
  if ((misses.get(pass.id) ?? 0) >= MAX_MISSES) return { ok: false, status: 429, error: "Too many tries. Please ask at the desk." };

  const who = input.memberId ? await memberById(input.memberId) : null;
  const found = who ?? (input.phone ? await memberByPhone(input.phone) : null);
  if (!found) {
    if (misses.size > 5000) misses.clear();
    misses.set(pass.id, (misses.get(pass.id) ?? 0) + 1);
    return { ok: false, status: 404, error: input.phone && !normalizePhone(input.phone) ? "Enter your 10-digit mobile number." : "That number isn't on the member list. Ask the desk to add you." };
  }
  const r = await markPresent(found.id, pass.source);
  if (!r.ok) return { ok: false, status: 500, error: r.error };
  const a = admin()!;
  const [mine, all] = await Promise.all([
    a.from("checkins").select("member_id", { count: "exact", head: true }).eq("member_id", found.id).gte("date", istToday().slice(0, 8) + "01"),
    a.from("checkins").select("member_id", { count: "exact", head: true }).eq("date", istToday()),
  ]);
  return {
    ok: true,
    already: r.already,
    name: (found.name || "").trim().split(/\s+/)[0] || "there",
    memberId: found.id,
    visits: mine.count ?? 1,
    todayCount: all.count ?? 1,
    ratingKey: signMember("rating", found.id, istToday(), secret()),
  };
}

export async function saveRating(key: string, stars: number, effort: number | null, note: string): Promise<{ ok: boolean; error?: string }> {
  const a = admin();
  const r = readMember("rating", key, secret());
  if (!a || !r) return { ok: false, error: "Scan in first, then rate the session." };
  if (r.extra < plusDays(istToday(), -1)) return { ok: false, error: "That session is too old to rate." };
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) return { ok: false, error: "Pick 1 to 5 stars." };
  const e = effort !== null && Number.isInteger(effort) && effort >= 1 && effort <= 10 ? effort : null;
  const { error } = await a.from("session_feedback").upsert({ member_id: r.memberId, date: r.extra, stars, effort: e, note: note.trim().slice(0, 300) || null }, { onConflict: "member_id,date" });
  return error ? { ok: false, error: "Couldn't save your rating." } : { ok: true };
}

/* ---------------- admin reads ---------------- */

export type DayRow = { member_id: string; name: string; phone: string | null; plan_name: string | null; renews_on: string | null; at: string; source: Source; marked_by: string | null };

export async function dayList(date: string): Promise<{ ready: boolean; rows: DayRow[] }> {
  const a = admin();
  if (!a) return { ready: false, rows: [] };
  type Raw = { member_id: string; created_at: string; source?: Source; marked_by?: string | null; members: { name: string; phone: string | null; plan_name: string | null; renews_on: string | null } | null };
  const who = "members(name, phone, plan_name, renews_on)";
  const q = (cols: string) => a.from("checkins").select(cols).eq("date", date).order("created_at", { ascending: false }).limit(1000);
  let ready = true;
  let res = await q(`member_id, created_at, source, marked_by, ${who}`);
  if (missing007(res.error)) {
    ready = false;
    res = await q(`member_id, created_at, ${who}`);
  }
  const rows = ((res.data ?? []) as unknown as Raw[]).map((r) => ({
    member_id: r.member_id,
    name: r.members?.name || "—",
    phone: r.members?.phone ?? null,
    plan_name: r.members?.plan_name ?? null,
    renews_on: r.members?.renews_on ?? null,
    at: r.created_at,
    source: r.source ?? "app",
    marked_by: r.marked_by ?? null,
  }));
  return { ready, rows };
}

/** Just what the desk screen shows: how many so far and the last five. */
export async function latestToday(): Promise<{ count: number; rows: { member_id: string; name: string; at: string }[] }> {
  const a = admin();
  if (!a) return { count: 0, rows: [] };
  const { data, count } = await a.from("checkins").select("member_id, created_at, members(name)", { count: "exact" }).eq("date", istToday()).order("created_at", { ascending: false }).limit(5);
  return { count: count ?? 0, rows: ((data ?? []) as unknown as { member_id: string; created_at: string; members: { name: string } | null }[]).map((r) => ({ member_id: r.member_id, name: r.members?.name || "—", at: r.created_at })) };
}

export async function findForDesk(q: string): Promise<{ id: string; name: string; phone: string | null; plan_name: string | null; renews_on: string | null }[]> {
  const a = admin();
  const s = likeText(q);
  const digits = phoneDigits(q);
  if (!a || s.length < 2) return [];
  const { data } = await a.from("members").select("id, name, phone, plan_name, renews_on").or([`name.ilike.%${s}%`, ...(digits ? [`phone.ilike.%${digits}%`] : [])].join(",")).order("name").limit(12);
  const notMembers = await staffOnlyIds();
  return ((data ?? []) as { id: string; name: string; phone: string | null; plan_name: string | null; renews_on: string | null }[]).filter((m) => !notMembers.has(m.id));
}
