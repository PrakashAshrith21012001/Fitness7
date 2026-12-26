import type { Metadata } from "next";
import { cookies } from "next/headers";
import { brand, contact } from "@f7/content";
import { memberById, openScan, readMe } from "@/server/attendance";
import { CheckInForm } from "./CheckInForm";
import { ME_COOKIE } from "./cookie";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Check in", robots: { index: false, follow: false }, referrer: "no-referrer" };

/**
 * /in/<code> — where the gym's QR leads. Any phone camera opens it, so a
 * member can check in with or without the app. First time they type their
 * number; after that the phone remembers them and it's one tap.
 */
export default async function ScanPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const scan = await openScan(token);
  const me = readMe((await cookies()).get(ME_COOKIE)?.value);
  const known = scan.ok && me ? await memberById(me) : null;

  return (
    <main className="grid min-h-dvh place-items-center bg-paper px-4 py-10 text-fg">
      <article className="w-full max-w-md rounded-[24px] border border-line bg-surface p-6 sm:p-8">
        <p className="text-sm font-semibold text-muted">{brand.fullName}</p>
        {scan.ok ? (
          <CheckInForm pass={scan.pass} knownName={known ? (known.name.trim().split(/\s+/)[0] || "there") : null} />
        ) : (
          <>
            <h1 className="mt-2 font-display text-3xl font-bold">{scan.reason === "expired" ? "That code has changed" : "This isn’t a check-in code"}</h1>
            <p className="mt-3 text-muted">{scan.reason === "expired" ? "The QR at the desk changes every 30 seconds. Scan the one showing now." : "Scan the QR on the screen at the front desk."}</p>
          </>
        )}
        <p className="mt-8 text-sm text-muted">Trouble checking in? Ask at the desk or call <a className="underline" href={`tel:${contact.phone}`}>{contact.phoneDisplay}</a>.</p>
      </article>
    </main>
  );
}
