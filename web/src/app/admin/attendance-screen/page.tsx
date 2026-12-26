import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { brand } from "@f7/content";
import { currentStaff } from "@/server/admin-auth";
import { DeskScreen } from "./DeskScreen";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Check-in screen", robots: { index: false, follow: false } };

/** Full-screen QR for the tablet or monitor at the desk. Members scan it to check in. */
export default async function AttendanceScreen() {
  const { staff, needsRefresh } = await currentStaff();
  if (!staff) redirect(needsRefresh ? "/admin/refresh?next=/admin/attendance-screen" : "/admin/login");
  return <DeskScreen gym={brand.fullName} />;
}
