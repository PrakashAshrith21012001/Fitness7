import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { currentStaff } from "@/server/admin-auth";
import { istToday } from "@/server/admin-data";
import { dayList, screenUrl } from "@/server/attendance";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** The desk screen asks for this every few seconds: the current QR + who just walked in (first names only — it's a public screen). */
export async function GET() {
  const { staff, needsRefresh } = await currentStaff();
  if (!staff) return NextResponse.json({ error: "signed-out", needsRefresh }, { status: 401 });
  const { url, expiresIn } = screenUrl();
  const [svg, { rows }] = await Promise.all([QRCode.toString(url, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#121316", light: "#ffffff" } }), dayList(istToday())]);
  return NextResponse.json({
    svg,
    expiresIn,
    count: rows.length,
    latest: rows.slice(0, 5).map((r) => ({ id: r.member_id, name: r.name.trim().split(/\s+/)[0], at: r.at })),
  }, { headers: { "Cache-Control": "no-store" } });
}
