import { NextResponse } from "next/server";
import { saveRating } from "@/server/attendance";

export const runtime = "nodejs";

/** POST /api/checkin/rating — { key, stars, effort?, note? }. The key comes from a check-in. */
export async function POST(request: Request) {
  const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const r = await saveRating(String(b.key ?? "").slice(0, 200), Number(b.stars), b.effort == null ? null : Number(b.effort), String(b.note ?? ""));
  return r.ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: r.error }, { status: 400 });
}
