"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, BookOpen, ExternalLink, Search } from "lucide-react";
import {
  catalogEntries,
  catalogHaystack,
  catalogKinds,
  type CatalogKind,
} from "@/lib/admin-catalog";

export default function AdminCatalogPage() {
  const [checking, setChecking] = useState(true);
  const [authed, setAuthed] = useState(false);
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<CatalogKind | "all">("all");
  const [activeId, setActiveId] = useState(catalogEntries[0]?.id || "");

  useEffect(() => {
    fetch("/api/admin/session", { cache: "no-store" })
      .then((response) => response.json())
      .then((data) => {
        setAuthed(Boolean(data.authenticated));
        setChecking(false);
      })
      .catch(() => setChecking(false));
  }, []);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return catalogEntries.filter((entry) => {
      if (kind !== "all" && entry.kind !== kind) return false;
      if (!needle) return true;
      return catalogHaystack(entry).includes(needle);
    });
  }, [kind, query]);

  useEffect(() => {
    if (visible.length && !visible.some((entry) => entry.id === activeId)) {
      setActiveId(visible[0].id);
    }
  }, [activeId, visible]);

  if (checking) {
    return (
      <div className="flex min-h-[calc(100dvh-4.75rem)] items-center justify-center text-sm text-muted">
        Checking admin session...
      </div>
    );
  }

  if (!authed) {
    return (
      <div className="flex min-h-[calc(100dvh-4.75rem)] items-center justify-center px-4">
        <div className="w-full max-w-md rounded-[1.75rem] border border-gold-500/30 bg-navy-900/80 p-6 text-center">
          <h1 className="font-display text-3xl text-white">Catalog is private</h1>
          <p className="mt-3 text-sm text-muted">
            Sign in to Admin first. Then open Catalog from the left menu.
          </p>
          <Link href="/admin" className="btn-gold mt-5 inline-flex">
            Go to Admin login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-[calc(100dvh-4.75rem)] flex-col lg:h-[calc(100dvh-4.75rem)] lg:overflow-hidden">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-white/8 bg-navy-950/80 px-4 py-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="relative h-10 w-10 overflow-hidden rounded-full border border-gold-500/40">
            <Image src="/snn-logo.jpeg" alt="SNN Digital" fill className="object-cover" sizes="40px" />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-[0.16em] text-gold-400">Admin handbook</p>
            <h1 className="truncate font-display text-2xl text-white sm:text-3xl">Catalog</h1>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/admin" className="btn-outline !px-3 !py-2 text-sm">
            <ArrowLeft size={15} />
            Back to Admin
          </Link>
          <Link href="/" className="btn-outline !px-3 !py-2 text-sm">
            <ExternalLink size={15} />
            View website
          </Link>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col gap-4 px-4 py-4 lg:flex-row sm:px-5">
        <aside className="flex w-full shrink-0 flex-col gap-3 lg:w-[300px]">
          <label className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search a screen or a word"
              className="admin-input !py-2 !pl-9"
            />
          </label>
          <div className="flex flex-wrap gap-2">
            {catalogKinds.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setKind(item.id)}
                className={`rounded-full px-3 py-1.5 text-xs ${
                  kind === item.id ? "bg-gold-500 text-navy-950" : "bg-white/5 text-silver"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <nav className="admin-scroll max-h-[40vh] space-y-1 overflow-y-auto lg:max-h-none lg:flex-1">
            {visible.length === 0 && (
              <p className="px-2 py-3 text-sm text-muted">No screen matches that search.</p>
            )}
            {visible.map((entry) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => {
                  setActiveId(entry.id);
                  document.getElementById(entry.id)?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
                className={`block w-full rounded-2xl px-3 py-2.5 text-left text-sm ${
                  activeId === entry.id
                    ? "bg-gold-500 text-navy-950"
                    : "text-silver/80 hover:bg-white/5 hover:text-white"
                }`}
              >
                {entry.title}
              </button>
            ))}
          </nav>
        </aside>

        <main className="admin-scroll min-h-0 flex-1 space-y-4 overflow-y-auto pb-8">
          <section className="rounded-[1.75rem] border border-gold-500/25 bg-navy-800/40 p-5 sm:p-6">
            <p className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-gold-400">
              <BookOpen size={14} />
              How to use SNN Digital
            </p>
            <h2 className="mt-2 font-display text-3xl text-white sm:text-4xl">
              Read this once. Then run the shop with confidence.
            </h2>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted sm:text-base">
              This catalog explains every website screen and every Admin screen in simple
              language. Follow the full flows first: shopping, referral join, contact
              request, and reward payout. Then use the list to open any screen.
            </p>
          </section>

          {visible.map((entry) => (
            <article
              key={entry.id}
              id={entry.id}
              className="scroll-mt-4 rounded-[1.75rem] border border-white/8 bg-navy-800/35 p-5 sm:p-6"
            >
              <p className="text-[11px] uppercase tracking-[0.16em] text-emerald-400">
                {catalogKinds.find((item) => item.id === entry.kind)?.label}
              </p>
              <h2 className="mt-1 font-display text-3xl text-white">{entry.title}</h2>
              <p className="mt-2 text-sm text-gold-400">{entry.where}</p>
              <p className="mt-1 text-sm text-muted">Who uses it: {entry.who}</p>
              <p className="mt-4 text-sm leading-relaxed text-silver/90 sm:text-base">{entry.summary}</p>

              <h3 className="mt-5 text-sm font-semibold text-white">What you will see</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed text-muted">
                {entry.see.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>

              <h3 className="mt-5 text-sm font-semibold text-white">How to use it</h3>
              <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm leading-relaxed text-silver/85">
                {entry.steps.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ol>

              {entry.notes && entry.notes.length > 0 && (
                <>
                  <h3 className="mt-5 text-sm font-semibold text-white">Good to remember</h3>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed text-muted">
                    {entry.notes.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </>
              )}

              {entry.openHref && (
                <Link
                  href={entry.openHref}
                  target={entry.openHref.startsWith("/admin") ? undefined : "_blank"}
                  className="btn-outline mt-5 inline-flex !px-3 !py-2 text-sm"
                >
                  <ExternalLink size={14} />
                  {entry.openLabel || "Open this screen"}
                </Link>
              )}
            </article>
          ))}
        </main>
      </div>
    </div>
  );
}
