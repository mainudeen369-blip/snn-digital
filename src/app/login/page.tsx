"use client";

import Link from "next/link";
import { useState } from "react";
import { FadeUp } from "@/components/Motion";
import { customerOrders, formatINR } from "@/lib/data";

export default function LoginPage() {
  const [mode, setMode] = useState<"login" | "register" | "dashboard">("login");
  const [partnerOptIn, setPartnerOptIn] = useState(false);

  if (mode === "dashboard") {
    return (
      <div className="section-pad pt-10">
        <div className="container-x max-w-3xl space-y-6">
          <FadeUp>
            <p className="text-xs uppercase tracking-[0.16em] text-gold-400">
              Customer dashboard
            </p>
            <h1 className="mt-2 font-display text-5xl text-silver">Welcome back</h1>
            <p className="mt-2 text-muted">
              Demo session — profile, orders and optional partner opt-in.
            </p>
          </FadeUp>

          <div className="rounded-3xl border border-white/8 bg-navy-800/40 p-6">
            <h2 className="font-display text-3xl text-white">Recent orders</h2>
            <div className="mt-4 space-y-3">
              {customerOrders.map((o) => (
                <div
                  key={o.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/8 px-4 py-3"
                >
                  <div>
                    <p className="font-medium text-white">{o.id}</p>
                    <p className="text-sm text-muted">
                      {o.items} · {o.date}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">{formatINR(o.total)}</p>
                    <p className="text-xs text-emerald-400">{o.status}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link href="/partner" className="btn-emerald">
              Partner dashboard
            </Link>
            <Link href="/shop" className="btn-outline">
              Continue shopping
            </Link>
            <button
              type="button"
              className="btn-outline"
              onClick={() => setMode("login")}
            >
              Logout
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="section-pad pt-10">
      <div className="container-x max-w-md">
        <FadeUp>
          <div className="rounded-[2rem] glass gold-border p-7">
            <div className="mb-6 flex gap-2">
              <button
                type="button"
                onClick={() => setMode("login")}
                className={`flex-1 rounded-full py-2.5 text-sm ${
                  mode === "login" ? "bg-gold-500 text-navy-950" : "bg-white/5"
                }`}
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => setMode("register")}
                className={`flex-1 rounded-full py-2.5 text-sm ${
                  mode === "register" ? "bg-gold-500 text-navy-950" : "bg-white/5"
                }`}
              >
                Register
              </button>
            </div>

            <h1 className="font-display text-4xl text-silver">
              {mode === "login" ? "Secure login" : "Create account"}
            </h1>
            <p className="mt-2 text-sm text-muted">
              Demo only — no OTP or password hashing yet.
            </p>

            <form
              className="mt-6 space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                setMode("dashboard");
              }}
            >
              {mode === "register" && (
                <label className="block text-sm">
                  <span className="text-muted">Full name</span>
                  <input
                    required
                    className="mt-1 w-full rounded-xl border border-white/10 bg-navy-950/70 px-3 py-2.5 outline-none focus:border-gold-500/50"
                  />
                </label>
              )}
              <label className="block text-sm">
                <span className="text-muted">Email or mobile</span>
                <input
                  required
                  className="mt-1 w-full rounded-xl border border-white/10 bg-navy-950/70 px-3 py-2.5 outline-none focus:border-gold-500/50"
                />
              </label>
              <label className="block text-sm">
                <span className="text-muted">Password</span>
                <input
                  type="password"
                  required
                  className="mt-1 w-full rounded-xl border border-white/10 bg-navy-950/70 px-3 py-2.5 outline-none focus:border-gold-500/50"
                />
              </label>

              {mode === "register" && (
                <label className="flex items-start gap-2 text-xs text-muted">
                  <input
                    type="checkbox"
                    checked={partnerOptIn}
                    onChange={(e) => setPartnerOptIn(e.target.checked)}
                    className="mt-0.5 accent-emerald-500"
                  />
                  Optional: opt in to the Referral Earning Program as a partner
                  (informed consent — separate from shopping).
                </label>
              )}

              <button type="submit" className="btn-gold w-full">
                {mode === "login" ? "Login" : "Create account"}
              </button>
            </form>
          </div>
        </FadeUp>
      </div>
    </div>
  );
}
