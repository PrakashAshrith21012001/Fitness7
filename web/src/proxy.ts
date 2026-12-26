import { NextResponse, type NextRequest } from "next/server";

/**
 * Keeps staff signed in. Their access pass lasts an hour; when it runs out,
 * this swaps the 30-day refresh pass for a new one before the page, form or
 * download runs. Without it, a form filled in after an hour was thrown away
 * and the person was sent to the sign-in page.
 */
const AT = "f7_adm_at"; // same names as server/admin-auth.ts
const RT = "f7_adm_rt";
const url = process.env.SUPABASE_URL?.trim() || process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const key = (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY)?.trim();

export async function proxy(request: NextRequest) {
  const refresh = request.cookies.get(RT)?.value;
  if (!refresh || request.cookies.get(AT)?.value || !url || !key) return NextResponse.next();
  let r: { access_token?: string; refresh_token?: string; expires_in?: number } | null = null;
  try {
    const res = await fetch(`${url}/auth/v1/token?grant_type=refresh_token`, { method: "POST", headers: { apikey: key, "content-type": "application/json" }, body: JSON.stringify({ refresh_token: refresh }), signal: AbortSignal.timeout(8000) });
    if (res.ok) r = await res.json();
  } catch {
    /* Supabase unreachable: carry on, the page will send them to sign in */
  }
  if (!r?.access_token || !r.refresh_token) return NextResponse.next();
  request.cookies.set(AT, r.access_token);
  request.cookies.set(RT, r.refresh_token);
  const out = NextResponse.next({ request: { headers: new Headers(request.headers) } });
  const opts = { httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/" };
  out.cookies.set(AT, r.access_token, { ...opts, maxAge: Math.max(60, (r.expires_in ?? 3600) - 60) });
  out.cookies.set(RT, r.refresh_token, { ...opts, maxAge: 60 * 60 * 24 * 30 });
  return out;
}

export const config = { matcher: ["/admin/:path*", "/api/admin/:path*"] };
