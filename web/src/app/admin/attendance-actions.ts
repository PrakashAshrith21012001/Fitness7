"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import type { StaffRole } from "@f7/content";
import { can, currentStaff } from "@/server/admin-auth";
import { markPresent, setPoster, undoPresent } from "@/server/attendance";
import { admin } from "@/server/supabase";
import { addLeadEvent, createLead, LEAD_SOURCES, updateLead } from "@/server/crm";
import { isIso, normalizePhone } from "@/lib/billing";

const str = (fd: FormData, k: string, max = 300) => String(fd.get(k) ?? "").trim().slice(0, max);
const ID = /^[0-9a-f-]{36}$/i;
function back(path: string, q: Record<string, string>): never {
  redirect(`${path}${path.includes("?") ? "&" : "?"}${new URLSearchParams(q)}`);
}
async function requireRole(min: StaffRole) {
  const { staff } = await currentStaff();
  if (!staff) redirect("/admin/login?error=expired");
  if (!can(staff, min)) redirect("/admin?error=role");
  return staff!;
}

/* attendance */

/** These two answer the page instead of reloading it: the list has already changed on screen. */
export async function markPresentNow(id: string): Promise<{ ok: boolean; error?: string }> {
  const staff = await requireRole("coach");
  if (typeof id !== "string" || !ID.test(id)) return { ok: false, error: "Pick a member." };
  const r = await markPresent(id, "desk", staff.name);
  if (r.ok) { revalidatePath("/admin/attendance"); revalidatePath("/admin"); }
  return r.ok ? { ok: true } : { ok: false, error: r.error };
}

export async function undoPresentNow(id: string): Promise<{ ok: boolean; error?: string }> {
  await requireRole("coach");
  if (typeof id !== "string" || !ID.test(id)) return { ok: false, error: "Pick a member." };
  const r = await undoPresent(id);
  if (r.ok) { revalidatePath("/admin/attendance"); revalidatePath("/admin"); }
  return r;
}

export async function posterAction(fd: FormData) {
  await requireRole("admin");
  const on = str(fd, "on") === "1";
  const r = await setPoster(on);
  if (!r.ok) back("/admin/attendance", { error: r.error ?? "Couldn't save." });
  if (on) redirect("/admin/attendance-poster");
  back("/admin/attendance", { ok: "The wall poster no longer works. Take it down." });
}

/* leads */

export async function addLeadAction(fd: FormData) {
  const staff = await requireRole("coach");
  const name = str(fd, "name", 60);
  const phone = normalizePhone(str(fd, "phone", 20));
  const source = str(fd, "source", 20);
  const follow = str(fd, "follow_up_on", 10);
  if (name.length < 2) back("/admin/leads", { error: "Enter their name." });
  if (!phone) back("/admin/leads", { error: "Enter a 10-digit Indian mobile number." });
  const r = await createLead({ name, phone, interest: str(fd, "interest", 60), source: LEAD_SOURCES.some((s) => s.id === source) ? source : "walkin", followUpOn: isIso(follow) ? follow : null, by: staff.name });
  revalidatePath("/admin/leads");
  revalidatePath("/admin");
  back("/admin/leads", r.ok ? { ok: `${name} added.` } : { error: r.error });
}

export async function saveLeadAction(fd: FormData) {
  const staff = await requireRole("coach");
  const id = str(fd, "id", 80);
  const ret = str(fd, "return", 160).startsWith("/admin/leads") ? str(fd, "return", 160) : "/admin/leads";
  const status = str(fd, "status", 20);
  const follow = str(fd, "follow_up_on", 10);
  if (!admin() || !ID.test(id) || !["new", "contacted", "joined", "lost"].includes(status)) back(ret, { error: "Bad request." });
  const r = await updateLead(id, { status, followUpOn: isIso(follow) && (status === "new" || status === "contacted") ? follow : null, by: staff.name });
  const note = str(fd, "note", 500);
  const kind = str(fd, "kind", 20);
  if (r.ok && note) await addLeadEvent(id, ["call", "whatsapp", "visit", "note"].includes(kind) ? kind : "note", note, staff.name);
  revalidatePath("/admin/leads");
  revalidatePath("/admin");
  back(ret, r.ok ? { ok: "Saved." } : { error: r.error });
}
