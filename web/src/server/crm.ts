import "server-only";
import type { LeadStatus } from "@f7/content";
import { admin } from "./supabase";
import { istToday } from "./admin-data";
import { normalizePhone } from "@/lib/billing";
import { missing007 } from "./attendance";

/** Enquiries → members: status, the next follow-up date, and a history of every contact. */

export const LEAD_SOURCES = [
  { id: "website", label: "Website" },
  { id: "app", label: "App" },
  { id: "walkin", label: "Walk-in" },
  { id: "phone", label: "Phone call" },
  { id: "whatsapp", label: "WhatsApp" },
  { id: "instagram", label: "Instagram" },
  { id: "referral", label: "Friend of a member" },
];
export const STATUS_LABEL: Record<string, string> = { new: "New", contacted: "In touch", joined: "Joined", lost: "Not joining" };
export const sourceLabel = (id: string) => LEAD_SOURCES.find((s) => s.id === id)?.label ?? id;
const RUN_007 = "Run migration-007 in Supabase first.";

export type LeadEvent = { id: string; kind: string; body: string; by_name: string; created_at: string };
export type CrmLead = { id: string; name: string; phone: string; interest: string | null; message: string | null; source: string; status: LeadStatus; note: string | null; follow_up_on: string | null; handled_by: string | null; created_at: string; events: LeadEvent[] };

export async function crmLeads(): Promise<{ ready: boolean; leads: CrmLead[] }> {
  const a = admin();
  if (!a) return { ready: false, leads: [] };
  let { data, error } = await a.from("leads").select("*, lead_events(id, kind, body, by_name, created_at)").order("created_at", { ascending: false }).limit(500);
  const ready = !error;
  if (missing007(error)) ({ data, error } = await a.from("leads").select("*").order("created_at", { ascending: false }).limit(500));
  type Raw = Omit<CrmLead, "events"> & { lead_events?: LeadEvent[] };
  return {
    ready,
    leads: ((data ?? []) as Raw[]).map(({ lead_events, ...l }) => ({ ...l, follow_up_on: l.follow_up_on ?? null, handled_by: l.handled_by ?? null, events: (lead_events ?? []).sort((x, y) => y.created_at.localeCompare(x.created_at)) })),
  };
}

/** Open enquiries whose follow-up date is today or earlier. */
export async function followUpsDue(): Promise<number> {
  const a = admin();
  if (!a) return 0;
  const { count } = await a.from("leads").select("id", { count: "exact", head: true }).in("status", ["new", "contacted"]).lte("follow_up_on", istToday());
  return count ?? 0;
}

type Result = { ok: true } | { ok: false; error: string };

export async function createLead(l: { name: string; phone: string; interest: string; source: string; followUpOn: string | null; by: string }): Promise<Result> {
  const a = admin();
  if (!a) return { ok: false, error: "Supabase isn't configured." };
  const { error } = await a.from("leads").insert({ name: l.name, phone: l.phone, interest: l.interest || null, source: l.source, follow_up_on: l.followUpOn, handled_by: l.by });
  if (!error) return { ok: true };
  return { ok: false, error: missing007(error) || error.code === "23514" ? RUN_007 : error.message };
}

export async function updateLead(id: string, p: { status: string; followUpOn: string | null; by: string }): Promise<Result> {
  const a = admin();
  if (!a) return { ok: false, error: "Supabase isn't configured." };
  const { data: before } = await a.from("leads").select("status").eq("id", id).maybeSingle();
  const { error } = await a.from("leads").update({ status: p.status, follow_up_on: p.followUpOn, handled_by: p.by, updated_at: new Date().toISOString() }).eq("id", id);
  if (missing007(error)) {
    // before migration-007: the status still saves
    const old = await a.from("leads").update({ status: p.status, updated_at: new Date().toISOString() }).eq("id", id);
    return old.error ? { ok: false, error: old.error.message } : { ok: true };
  }
  if (error) return { ok: false, error: error.message };
  const was = (before as { status: string } | null)?.status;
  if (was && was !== p.status) await addLeadEvent(id, "status", `${STATUS_LABEL[was] ?? was} → ${STATUS_LABEL[p.status] ?? p.status}`, p.by);
  return { ok: true };
}

export async function addLeadEvent(leadId: string, kind: string, body: string, by: string) {
  await admin()?.from("lead_events").insert({ lead_id: leadId, kind, body, by_name: by });
}

/** Someone who enquired has now been added as a member: close their open enquiries, however the number was typed. */
export async function markJoined(phone91: string, by: string) {
  const a = admin();
  if (!a) return;
  const { data } = await a.from("leads").select("id, phone, status").in("status", ["new", "contacted"]).order("created_at", { ascending: false }).limit(1000);
  const mine = ((data ?? []) as { id: string; phone: string; status: string }[]).filter((l) => normalizePhone(l.phone) === phone91);
  if (!mine.length) return;
  const ids = mine.map((l) => l.id);
  const row = { status: "joined", updated_at: new Date().toISOString() };
  const { error } = await a.from("leads").update({ ...row, follow_up_on: null, handled_by: by }).in("id", ids);
  if (missing007(error)) { await a.from("leads").update(row).in("id", ids); return; }
  await a.from("lead_events").insert(mine.map((l) => ({ lead_id: l.id, kind: "status", body: `${STATUS_LABEL[l.status] ?? l.status} → ${STATUS_LABEL.joined}`, by_name: by })));
}
