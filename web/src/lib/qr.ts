import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * Attendance QR tokens. No table: everything is signed with a server secret.
 *
 *   screen  the QR on the desk screen. Changes every 30 s and is accepted for
 *           about 90 s, so a photo sent to a friend at home doesn't work.
 *   poster  the printed QR. Doesn't expire; making a new poster raises the
 *           version, which stops the old one.
 *   pass    what a scan is swapped for: 10 minutes to type your number.
 *   rating  given after a check-in: lets that member rate that day, nothing else.
 *   me      remembers a member on their own phone (cookie).
 */

export const SLOT_SECONDS = 30;
/** the current code plus the two before it */
const SLOTS_ACCEPTED = 3;
const PASS_MINUTES = 10;

export type ScanSource = "screen" | "poster";

const mac = (kind: string, body: string, secret: string, len = 20) => createHmac("sha256", secret).update(`${kind}:${body}`).digest("hex").slice(0, len);
const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
const slotOf = (now: number) => Math.floor(now / 1000 / SLOT_SECONDS);

export function screenToken(secret: string, now = Date.now()): { token: string; expiresIn: number } {
  const slot = slotOf(now).toString(36);
  return { token: `s${slot}-${mac("screen", slot, secret)}`, expiresIn: SLOT_SECONDS - (Math.floor(now / 1000) % SLOT_SECONDS) };
}

export function posterToken(version: number, secret: string): string {
  return `p${version.toString(36)}-${mac("poster", version.toString(36), secret)}`;
}

/** `posterVersion` is the poster now on the wall, or null when there isn't one. */
export function readScan(token: string, secret: string, posterVersion: number | null, now = Date.now()): { ok: true; source: ScanSource } | { ok: false; reason: "bad" | "expired" } {
  const m = /^([sp])([0-9a-z]{1,10})-([0-9a-f]{20})$/.exec(token);
  if (!secret || !m) return { ok: false, reason: "bad" };
  const [, kind, n, sig] = m;
  if (!same(sig, mac(kind === "s" ? "screen" : "poster", n, secret))) return { ok: false, reason: "bad" };
  const value = parseInt(n, 36);
  if (kind === "p") return value === posterVersion ? { ok: true, source: "poster" } : { ok: false, reason: "expired" };
  const age = slotOf(now) - value;
  return age >= 0 && age < SLOTS_ACCEPTED ? { ok: true, source: "screen" } : { ok: false, reason: "expired" };
}

export function issuePass(source: ScanSource, secret: string, now = Date.now()): string {
  const body = `${source === "screen" ? "s" : "p"}.${(now + PASS_MINUTES * 60_000).toString(36)}.${randomBytes(6).toString("hex")}`;
  return `${body}.${mac("pass", body, secret)}`;
}

export function readPass(pass: string, secret: string, now = Date.now()): { source: ScanSource; id: string } | null {
  const p = pass.split(".");
  if (!secret || p.length !== 4 || !same(p[3], mac("pass", p.slice(0, 3).join("."), secret))) return null;
  if (parseInt(p[1], 36) < now) return null;
  return { source: p[0] === "s" ? "screen" : "poster", id: p[2] };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function signMember(kind: "me" | "rating", memberId: string, extra: string, secret: string): string {
  const body = `${memberId}.${extra}`;
  return `${body}.${mac(kind, body, secret)}`;
}
export function readMember(kind: "me" | "rating", value: string | undefined, secret: string): { memberId: string; extra: string } | null {
  const p = (value ?? "").split(".");
  if (!secret || p.length !== 3 || !UUID.test(p[0]) || !same(p[2], mac(kind, `${p[0]}.${p[1]}`, secret))) return null;
  return { memberId: p[0], extra: p[1] };
}
