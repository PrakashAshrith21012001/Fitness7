"use client";
export function PrintButton() {
  return <button type="button" onClick={() => window.print()} className="min-h-[44px] rounded-full bg-[#121316] px-6 font-bold text-[#ffffff]">Print or save as PDF</button>;
}
