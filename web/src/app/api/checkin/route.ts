import { NextResponse } from "next/server";
import { userFromRequest } from "@/server/supabase";
import { checkInWithScan } from "@/server/attendance";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/checkin — the app's scan. Body: { code, phone }. `code` is what
 * the QR holds (the whole link or just the token). A signed-in member is taken
 * from their login; otherwise the number on their profile is used.
 */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { code?: unknown; phone?: unknown };
  const code = String(body.code ?? "").slice(0, 300);
  const token = /(?:^|\/in\/)([sp][0-9a-z]{1,10}-[0-9a-f]{20})(?:$|[?#/])/.exec(code)?.[1];
  if (!token) return NextResponse.json({ error: "That isn't the gym's check-in QR." }, { status: 400 });
  const auth = await userFromRequest(request);
  const r = await checkInWithScan({ token, memberId: auth.user?.id, phone: String(body.phone ?? "").slice(0, 20) });
  if (!r.ok) return NextResponse.json({ error: r.error }, { status: r.status });
  return NextResponse.json({ ok: true, already: r.already, name: r.name, visits: r.visits, todayCount: r.todayCount, ratingKey: r.ratingKey });
}
