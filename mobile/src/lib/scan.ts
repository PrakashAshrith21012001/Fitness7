import AsyncStorage from "@react-native-async-storage/async-storage";
import { api, ApiError } from "@/lib/api";

/** Checking in by QR, and the rating that follows. The website's server decides; the app only sends what the camera read. */

export type Scan = { date: string; already: boolean; name: string; visits: number; todayCount: number; ratingKey: string; rated?: boolean };
const KEY = "f7-scan";

export const looksLikeOurs = (data: string) => /\/in\/[sp][0-9a-z]{1,10}-[0-9a-f]{20}(?:$|[?#/])/.test(data);

export async function sendScan(code: string, phone: string | undefined, date: string): Promise<Scan> {
  const r = await api<Omit<Scan, "date">>("/api/checkin", { body: { code, phone }, timeoutMs: 45_000 });
  const s: Scan = { date, already: r.already, name: r.name, visits: r.visits, todayCount: r.todayCount, ratingKey: r.ratingKey };
  const before = await lastScan(date);
  if (before?.rated) s.rated = true;
  await keep(s);
  return s;
}
const keep = (s: Scan) => AsyncStorage.setItem(KEY, JSON.stringify(s)).catch(() => {});

/** Today's scan, if there was one. */
export async function lastScan(date: string): Promise<Scan | null> {
  try {
    const s = JSON.parse((await AsyncStorage.getItem(KEY)) ?? "null") as Scan | null;
    return s?.date === date ? s : null;
  } catch {
    return null;
  }
}

export async function sendRating(s: Scan, stars: number, effort: number): Promise<void> {
  await api("/api/checkin/rating", { body: { key: s.ratingKey, stars, effort } });
  await keep({ ...s, rated: true });
}

export const scanError = (e: unknown) => (e instanceof ApiError && e.status ? e.message : "No internet right now. Ask the desk to mark you in.");
