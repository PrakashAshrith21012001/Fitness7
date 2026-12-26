"use server";

import { cookies } from "next/headers";
import { checkInWithScan, issueMe, readMe, saveRating } from "@/server/attendance";
import { ME_COOKIE } from "./cookie";

export type State = { done?: { name: string; already: boolean; visits: number; todayCount: number; ratingKey: string }; error?: string; phone?: string };

export async function checkInAction(_: State, fd: FormData): Promise<State> {
  const jar = await cookies();
  const phone = String(fd.get("phone") ?? "").slice(0, 20);
  const me = fd.get("known") === "1" ? readMe(jar.get(ME_COOKIE)?.value) : null;
  const r = await checkInWithScan({ pass: String(fd.get("pass") ?? ""), phone, memberId: me ?? undefined });
  if (!r.ok) return { error: r.error, phone };
  jar.set(ME_COOKIE, issueMe(r.memberId), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/in", maxAge: 60 * 60 * 24 * 365 });
  return { done: { name: r.name, already: r.already, visits: r.visits, todayCount: r.todayCount, ratingKey: r.ratingKey } };
}

export async function rateAction(key: string, stars: number) {
  return saveRating(key, stars, null, "");
}
