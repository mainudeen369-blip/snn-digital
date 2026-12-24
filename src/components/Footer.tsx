"use client";

import Link from "next/link";
import { useStore } from "@/context/StoreContext";

export function Footer() {
  const { config } = useStore();

  return (
    <footer className="mt-10 border-t border-white/8 bg-navy-950/70">
      <div className="container-x grid gap-8 px-5 py-12 md:grid-cols-3 md:px-8">
        <div>
          <p className="font-display text-2xl gold-text">{config.brand.name}</p>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
            {config.brand.footerBlurb}
          </p>
          <p className="mt-3 text-sm text-muted">
            {config.brand.supportEmail}
            {config.brand.supportPhone ? ` · ${config.brand.supportPhone}` : ""}
          </p>
        </div>
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-gold-400">
            {config.content.footerExploreTitle}
          </p>
          <div className="mt-3 flex flex-col gap-2 text-sm text-silver/80">
            <Link href="/">Home</Link>
            <Link href="/shop">Shop</Link>
            <Link href="/umrah">Umrah packages</Link>
            {config.referral.enabled && (
              <Link href="/referral">{config.referral.programName}</Link>
            )}
            <Link href="/partner">{config.content.navPartnerLabel} dashboard</Link>
          </div>
        </div>
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-gold-400">
            {config.content.footerNoteTitle}
          </p>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            {config.content.footerNote}
          </p>
        </div>
      </div>
      <div className="border-t border-white/5 px-5 py-4 text-center text-xs text-muted">
        © {new Date().getFullYear()} {config.brand.name}
      </div>
    </footer>
  );
}
