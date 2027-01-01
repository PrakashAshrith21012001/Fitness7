import "server-only";
import { admin } from "./supabase";

/**
 * Per-member daily limits for the food routes, kept in `api_usage`
 * (one row per member × day × kind) via the `bump_api_usage` function in
 * supabase/schema.sql. Tokens are added to the same row so the owner
 * dashboard can show what the feature costs.
 */

export const LIMITS = { food_text: 200, food_photo: 20 } as const;
export type UsageKind = keyof typeof LIMITS;

export async function usedToday(memberId: string, kind: UsageKind): Promise<number> {
  const c = admin();
  if (!c) return 0;
  const { data } = await c
    .from("api_usage")
    .select("count")
    .eq("member_id", memberId)
    .eq("kind", kind)
    .eq("date", new Date().toISOString().slice(0, 10))
    .maybeSingle();
  return (data?.count as number | undefined) ?? 0;
}

/** Record one call (+tokens). Returns the new count for today. */
export async function bump(memberId: string, kind: UsageKind, inputTokens: number, outputTokens: number): Promise<number> {
  const c = admin();
  if (!c) return 0;
  const { data, error } = await c.rpc("bump_api_usage", { p_member: memberId, p_kind: kind, p_in: inputTokens, p_out: outputTokens });
  if (error) {
    console.error("food: bump_api_usage failed", error.message);
    return 0;
  }
  return (data as number) ?? 0;
}

export const LIMIT_MESSAGE: Record<UsageKind, string> = {
  food_text: "You've logged a lot today — text logging resets at midnight. You can still add from Recent.",
  food_photo: "20 photos a day is the limit — type the meal instead and it still counts.",
};

/* ---------------- who may have a photo read ---------------- */

/**
 * The app people open from our link has no login yet, only the number on their
 * profile, the same one the check-in QR uses. So a photo is counted against:
 *   the signed-in member, else the member with that number, else the visitor's
 *   address (a few tries a day, for the owner and for people trying the app).
 * On top of that the whole gym has a daily ceiling, so a stranger can't run up
 * the bill. The monthly limit set in the Claude console is the last stop.
 */
export const GUEST_PHOTOS = 6;
const GYM_PHOTOS = Math.max(1, Number(process.env.FOOD_PHOTO_DAILY) || 150);

const indiaDay = () => new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10);
let tally = { day: "", by: new Map<string, number>(), all: 0 };
const todayTally = () => (tally.day === indiaDay() ? tally : (tally = { day: indiaDay(), by: new Map(), all: 0 }));

export type PhotoCaller = { key: string; memberId: string | null; limit: number };

export async function photoCaller(request: Request, signedInId: string | null): Promise<PhotoCaller> {
  if (signedInId) return { key: signedInId, memberId: signedInId, limit: LIMITS.food_photo };
  const c = admin();
  const phone = (request.headers.get("x-f7-phone") ?? "").replace(/\D/g, "").slice(-10);
  if (c && phone.length === 10) {
    const { data } = await c.from("members").select("id").in("phone", [`91${phone}`, `+91${phone}`, phone]).limit(1);
    const id = (data?.[0] as { id: string } | undefined)?.id;
    if (id) return { key: id, memberId: id, limit: LIMITS.food_photo };
  }
  // Render sits behind Cloudflare, which names the real visitor; the forwarded list is the fallback
  const ip = request.headers.get("cf-connecting-ip")?.trim() || request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  return { key: `ip:${ip}`, memberId: null, limit: GUEST_PHOTOS };
}

/** Why this photo can't be read today, or null when it can. */
export async function photoRefusal(who: PhotoCaller): Promise<string | null> {
  const t = todayTally();
  const used = Math.max(t.by.get(who.key) ?? 0, who.memberId ? await usedToday(who.memberId, "food_photo") : 0);
  if (used >= who.limit) return who.memberId ? LIMIT_MESSAGE.food_photo : `${GUEST_PHOTOS} photos a day without a membership. Type the meal instead and it still counts.`;
  let gym = t.all;
  const c = admin();
  if (c) {
    const { data } = await c.from("api_usage").select("count").eq("kind", "food_photo").eq("date", new Date().toISOString().slice(0, 10));
    gym = Math.max(gym, ((data as { count: number }[] | null) ?? []).reduce((n, r) => n + r.count, 0));
  }
  return gym >= GYM_PHOTOS ? "The gym has reached today's photo limit. Type the meal instead and it still counts." : null;
}

/** Counted before the call, so two taps at once can't slip past. */
export function countPhoto(who: PhotoCaller): number {
  const t = todayTally();
  const n = (t.by.get(who.key) ?? 0) + 1;
  t.by.set(who.key, n);
  t.all += 1;
  return n;
}
