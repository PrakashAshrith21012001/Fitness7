import "server-only";
import { treks as staticTreks, trekFromRow, type Trek, type TrekRow, type AnnouncementRow } from "@f7/content";
import { admin, allRows } from "./supabase";
import { memo } from "./memo";

/**
 * Treks and announcements for the public site and the app's /api routes.
 * Published rows from the database; the hand-written list in shared/gym.ts
 * when the table is empty or Supabase isn't configured, so the site never
 * shows a blank section.
 */

export const reservedCounts = () => memo("treks:counts", 60, loadReservedCounts);
async function loadReservedCounts(): Promise<Record<string, number>> {
  const a = admin();
  if (!a) return {};
  const data = await allRows<{ trek_id: string }>((x, y) => a.from("trek_reservations").select("trek_id").neq("status", "cancelled").order("trek_id").order("member_id").range(x, y)).catch(() => []);
  const out: Record<string, number> = {};
  for (const r of data) out[r.trek_id] = (out[r.trek_id] ?? 0) + 1;
  return out;
}

export const getPublishedTreks = () => memo("treks:published", 300, loadPublishedTreks).catch(() => ({ treks: staticTreks, source: "static" as const }));
async function loadPublishedTreks(): Promise<{ treks: Trek[]; source: "db" | "static" }> {
  const a = admin();
  if (!a) return { treks: staticTreks, source: "static" };
  const [{ data, error }, counts] = await Promise.all([a.from("treks").select("*").eq("status", "published").order("date"), reservedCounts()]);
  if (error) throw error; // not remembered; the built-in list shows until the database answers
  if (!data || data.length === 0) return { treks: staticTreks, source: "static" };
  return { treks: (data as TrekRow[]).map((r) => trekFromRow(r, counts[r.id] ?? 0)), source: "db" };
}

export const getActiveAnnouncements = (audience: "app" | "site") => memo(`notices:${audience}`, 300, () => loadAnnouncements(audience)).catch(() => [] as AnnouncementRow[]);
async function loadAnnouncements(audience: "app" | "site"): Promise<AnnouncementRow[]> {
  const a = admin();
  if (!a) return [];
  const today = new Date(Date.now() + 5.5 * 3_600_000).toISOString().slice(0, 10);
  const { data, error } = await a
    .from("announcements")
    .select("*")
    .lte("starts_on", today)
    .gte("ends_on", today)
    .in("audience", [audience, "both"])
    .order("starts_on", { ascending: false });
  if (error) throw error;
  return (data as AnnouncementRow[]) ?? [];
}
