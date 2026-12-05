"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV = [
  { href: "/", label: "Home" },
  { href: "/standings", label: "Standings" },
  { href: "/players", label: "Players" },
  { href: "/games", label: "Games" },
  { href: "/playoffs", label: "Playoffs" },
  { href: "/stats", label: "Stats" },
];

export default function Header() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-50">
      {/* Top bar */}
      <div className="h-10 bg-[#080808] border-b border-[#1e2230] flex items-center px-4 justify-between">
        <Link href="/" className="flex items-end gap-2">
          <span className="font-heading text-2xl font-black tracking-widest text-white leading-none">
            NABA
          </span>
        </Link>
        <span className="bg-[#C8102E] text-white text-[9px] font-heading font-bold tracking-widest px-2 py-0.5 rounded">
          SEASON VI
        </span>
      </div>

      {/* Nav bar */}
      <div className="bg-background border-b border-[#1e2230] flex items-center px-4">
        {NAV.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            className={`text-[13px] font-heading font-semibold tracking-wide px-4 h-10 flex items-center transition-colors ${
              pathname === href
                ? "border-b-2 border-[#C8102E] text-white"
                : "text-muted hover:text-white"
            }`}
          >
            {label}
          </Link>
        ))}
      </div>
    </header>
  );
}
