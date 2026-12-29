import Link from "next/link";

/** Long lists open with the first part, so the page stays quick on a phone. */
export function ShowAll({ shown, total, href }: { shown: number; total: number; href: string }) {
  if (shown >= total) return null;
  return <Link href={href} scroll={false} prefetch={false} className="mt-4 inline-flex min-h-[44px] items-center rounded-full border border-line px-5 text-sm font-bold">Show all {total}</Link>;
}
