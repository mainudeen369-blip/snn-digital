"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home } from "lucide-react";

export function HomeButton() {
  const pathname = usePathname();
  const onHome = pathname === "/";

  return (
    <div className="fixed inset-x-0 bottom-0 z-[60] border-t border-gold-500/25 bg-navy-950/95 px-4 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur">
      <Link
        href="/"
        className={`mx-auto flex h-11 max-w-md items-center justify-center gap-2 rounded-full text-sm font-semibold ${
          onHome ? "bg-gold-500 text-navy-950" : "border border-gold-500/40 bg-navy-900 text-gold-400"
        }`}
        aria-current={onHome ? "page" : undefined}
      >
        <Home size={16} />
        Home
      </Link>
    </div>
  );
}
