"use client";

import { useEffect, useRef } from "react";
import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import type { StaffRole } from "@f7/content";
import { cn } from "@/lib/cn";

const ITEMS: { href: string; label: string; min: StaffRole }[] = [
  { href: "/admin", label: "Today", min: "coach" },
  { href: "/admin/attendance", label: "Attendance", min: "coach" },
  { href: "/admin/members", label: "Members", min: "coach" },
  { href: "/admin/leads", label: "Enquiries", min: "coach" },
  { href: "/admin/dues", label: "Dues", min: "coach" },
  { href: "/admin/collections", label: "Collections", min: "admin" },
  { href: "/admin/reports", label: "Reports", min: "admin" },
  { href: "/admin/treks", label: "Treks", min: "coach" },
  { href: "/admin/announcements", label: "Announcements", min: "admin" },
  { href: "/admin/staff", label: "Staff", min: "owner" },
];
const RANK: Record<StaffRole, number> = { coach: 1, admin: 2, owner: 3 };

/** A small dot on the tab you pressed while its page is on the way. */
function Going() {
  const { pending } = useLinkStatus();
  return <i aria-hidden className={cn("ml-2 size-1.5 rounded-full bg-current transition-opacity", pending ? "animate-pulse opacity-100" : "opacity-0")} />;
}

export function AdminNav({ role }: { role: StaffRole }) {
  const path = usePathname();
  const nav = useRef<HTMLElement>(null);
  // on a phone the menu scrolls sideways: bring the open page's tab into view
  useEffect(() => {
    const el = nav.current?.querySelector<HTMLElement>("[aria-current=page]");
    if (el && nav.current) nav.current.scrollTo({ left: el.offsetLeft - nav.current.clientWidth / 2 + el.clientWidth / 2 });
  }, [path]);
  return (
    <nav ref={nav} className="relative flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:px-3 md:pb-0" aria-label="Admin">
      {ITEMS.filter((i) => RANK[role] >= RANK[i.min]).map((i) => {
        const on = i.href === "/admin" ? path === "/admin" : path.startsWith(i.href);
        return (
          <Link
            key={i.href}
            href={i.href}
            className={cn("whitespace-nowrap rounded-full px-4 py-2.5 text-sm font-semibold min-h-[44px] flex items-center", on ? "bg-green text-on-accent" : "text-white/80 hover:bg-surface-2")}
            aria-current={on ? "page" : undefined}
          >
            {i.label}
            <Going />
          </Link>
        );
      })}
    </nav>
  );
}
