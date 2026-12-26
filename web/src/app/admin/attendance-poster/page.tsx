import type { Metadata } from "next";
import { redirect } from "next/navigation";
import QRCode from "qrcode";
import { brand } from "@f7/content";
import { can, currentStaff } from "@/server/admin-auth";
import { posterUrl, posterVersion } from "@/server/attendance";
import { PrintButton } from "./PrintButton";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Check-in poster", robots: { index: false, follow: false } };

/** A4 poster with the wall QR. Print it, or save it as a PDF from the print window. */
export default async function Poster() {
  const { staff, needsRefresh } = await currentStaff();
  if (!staff) redirect(needsRefresh ? "/admin/refresh?next=/admin/attendance-poster" : "/admin/login");
  if (!can(staff, "admin")) redirect("/admin/attendance");
  const { version } = await posterVersion();
  if (!version) redirect("/admin/attendance?error=" + encodeURIComponent("Make a poster first."));
  const svg = await QRCode.toString(posterUrl(version), { type: "svg", margin: 1, errorCorrectionLevel: "Q", color: { dark: "#121316", light: "#ffffff" } });
  return (
    <main className="min-h-dvh bg-[#ffffff] px-6 py-10 text-[#121316] print:py-0">
      <style>{`@page{size:A4;margin:14mm}`}</style>
      <div className="mx-auto mb-8 flex max-w-xl justify-between print:hidden">
        <a href="/admin/attendance" className="inline-flex min-h-[44px] items-center underline">Back</a>
        <PrintButton />
      </div>
      <section className="mx-auto max-w-xl text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/logo-light@2x.png" alt={brand.fullName} className="mx-auto h-20 w-auto" />
        <h1 className="mt-8 font-display text-6xl font-bold leading-none">Scan to check in</h1>
        <p className="mt-4 text-xl">Open your phone camera and point it here.</p>
        <div className="mx-auto mt-8 max-w-[420px]" role="img" aria-label="Check-in QR code" dangerouslySetInnerHTML={{ __html: svg }} />
        <p className="mt-6 text-lg">First visit? Type the mobile number you joined with. Your phone remembers you after that.</p>
        <p className="mt-8 text-sm text-[#5c5f67]">Poster {version}</p>
      </section>
    </main>
  );
}
