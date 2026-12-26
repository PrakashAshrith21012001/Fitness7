import { NextResponse } from "next/server";
import { can, currentStaff } from "@/server/admin-auth";
import { EXPORTS, reportCsv, type ExportKind } from "@/server/reports";
import { isIso } from "@/lib/billing";

export const dynamic = "force-dynamic";

/** GET /admin/reports-export?kind=attendance&from=…&to=… → CSV (admin and owner). */
export async function GET(request: Request) {
  const { staff } = await currentStaff();
  const url = new URL(request.url);
  if (!can(staff, "admin")) return NextResponse.redirect(new URL("/admin/login", url));
  const kind = url.searchParams.get("kind") as ExportKind;
  const from = url.searchParams.get("from") ?? "";
  const to = url.searchParams.get("to") ?? "";
  if (!EXPORTS.includes(kind) || !isIso(from) || !isIso(to) || from > to) return NextResponse.json({ error: "Pick a report and dates." }, { status: 400 });
  return new NextResponse(await reportCsv(kind, from, to), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="fitness7-${kind}-${from}-to-${to}.csv"`, "Cache-Control": "no-store" },
  });
}
