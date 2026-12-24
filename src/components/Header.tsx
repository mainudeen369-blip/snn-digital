"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Bell, Menu, ShoppingBag, User, X } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useStore } from "@/context/StoreContext";

export function Header() {
  const pathname = usePathname();
  const { count, ready } = useCart();
  const { config } = useStore();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [accountLabel, setAccountLabel] = useState("Login");
  const [signedIn, setSignedIn] = useState(false);
  const [unread, setUnread] = useState(0);

  const links = [
    { href: "/", label: "Home" },
    { href: "/shop", label: "Shop" },
    { href: "/umrah", label: "Umrah" },
    ...(config.referral.enabled
      ? [{ href: "/referral", label: config.content.navReferralLabel }]
      : []),
    { href: "/partner", label: config.content.navPartnerLabel },
  ];

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    const refreshAccount = () => {
      fetch("/api/auth/me", { cache: "no-store" })
        .then((response) => response.json())
        .then((data) => {
          setAccountLabel(data.authenticated ? "Account" : "Login");
          setSignedIn(Boolean(data.authenticated));
          setUnread(Number(data.unreadNotifications) || 0);
        })
        .catch(() => setAccountLabel("Login"));
    };
    refreshAccount();
    const timer = setInterval(refreshAccount, 60000);
    window.addEventListener("snn-auth", refreshAccount);
    return () => {
      clearInterval(timer);
      window.removeEventListener("snn-auth", refreshAccount);
    };
  }, [pathname]);

  return (
    <header
      className={`sticky top-0 z-40 transition-all duration-300 ${
        scrolled ? "glass border-b border-white/5 py-2" : "bg-transparent py-4"
      }`}
    >
      <div className="container-x flex items-center justify-between gap-3 px-4 sm:px-5 md:px-8">
        <Link href="/" className="flex min-w-0 items-center gap-3">
          <span className="relative h-11 w-11 overflow-hidden rounded-full gold-border">
            <Image
              src={config.brand.logoUrl || "/snn-logo.jpeg"}
              alt={config.brand.name}
              fill
              className="object-cover"
              sizes="44px"
              priority
            />
          </span>
          <span className="hidden leading-tight min-[360px]:block">
            <span className="block font-display text-lg tracking-wide gold-text sm:text-xl">
              {config.brand.name}
            </span>
            <span className="hidden text-[11px] uppercase tracking-[0.18em] text-muted sm:block">
              {config.brand.tagline}
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex">
          {links.map((link) => {
            const active =
              link.href === "/"
                ? pathname === "/"
                : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-full px-3.5 py-2 text-sm transition ${
                  active
                    ? "bg-gold-500/15 text-gold-400"
                    : "text-silver/80 hover:bg-white/5 hover:text-white"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <Link
            href="/login"
            className="btn-outline !px-3.5 !py-2 text-sm max-sm:!h-10 max-sm:!w-10 max-sm:!px-0"
            aria-label={accountLabel}
          >
            <User size={18} className="sm:hidden" />
            <span className="hidden sm:inline">{accountLabel}</span>
          </Link>
          {signedIn && (
            <Link
              href="/partner#notifications"
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/5"
              aria-label={unread > 0 ? `${unread} new notifications` : "Notifications"}
            >
              <Bell size={18} />
              {unread > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[11px] font-bold text-white">
                  {unread}
                </span>
              )}
            </Link>
          )}
          <Link
            href="/cart"
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/5"
            aria-label="Cart"
          >
            <ShoppingBag size={18} />
            {ready && count > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-emerald-500 px-1 text-[11px] font-bold text-white">
                {count}
              </span>
            )}
          </Link>
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/5 lg:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-label="Menu"
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {open && (
        <div className="glass mt-2 border-y border-white/5 px-5 py-4 lg:hidden">
          <div className="flex flex-col gap-1">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-xl px-3 py-3 text-sm text-silver/90 hover:bg-white/5"
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
