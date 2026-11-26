"use client";

import { useState } from "react";
import {
  Boxes,
  LayoutDashboard,
  ShoppingBag,
  Users,
  Wallet,
} from "lucide-react";
import { FadeUp } from "@/components/Motion";
import {
  adminOrders,
  adminStats,
  adminWithdrawals,
  formatINR,
  products,
} from "@/lib/data";

const tabs = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "products", label: "Products", icon: Boxes },
  { id: "orders", label: "Orders", icon: ShoppingBag },
  { id: "partners", label: "Partners", icon: Users },
  { id: "withdrawals", label: "Withdrawals", icon: Wallet },
] as const;

type TabId = (typeof tabs)[number]["id"];

export default function AdminPage() {
  const [tab, setTab] = useState<TabId>("overview");

  return (
    <div className="section-pad pt-10">
      <div className="container-x">
        <FadeUp>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-400">
            Admin console
          </p>
          <h1 className="mt-2 font-display text-5xl text-silver">Operations preview</h1>
          <p className="mt-3 max-w-2xl text-muted">
            Demo admin for products, orders, partners and withdrawal review.
            Configurable level rules and audit logs land with the real API.
          </p>
        </FadeUp>

        <div className="mt-8 flex flex-wrap gap-2">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm transition ${
                tab === t.id
                  ? "bg-gold-500 text-navy-950"
                  : "border border-white/10 bg-white/5 text-silver/80 hover:border-gold-500/40"
              }`}
            >
              <t.icon size={15} />
              {t.label}
            </button>
          ))}
        </div>

        <div className="mt-8">
          {tab === "overview" && (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {adminStats.map((stat, i) => (
                <FadeUp key={stat.label} delay={i * 0.05}>
                  <div className="rounded-3xl border border-white/8 bg-navy-800/45 p-5">
                    <p className="text-xs uppercase tracking-[0.14em] text-muted">
                      {stat.label}
                    </p>
                    <p className="mt-3 font-display text-4xl text-white">{stat.value}</p>
                    <p className="mt-2 text-sm text-emerald-400">{stat.delta}</p>
                  </div>
                </FadeUp>
              ))}
            </div>
          )}

          {tab === "products" && (
            <div className="overflow-hidden rounded-3xl border border-white/8">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="bg-navy-800/70 text-xs uppercase tracking-[0.14em] text-muted">
                  <tr>
                    <th className="px-4 py-3 font-medium">SKU</th>
                    <th className="px-4 py-3 font-medium">Product</th>
                    <th className="px-4 py-3 font-medium">Category</th>
                    <th className="px-4 py-3 font-medium">Price</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => (
                    <tr key={p.id} className="border-t border-white/8 bg-navy-900/40">
                      <td className="px-4 py-3 text-muted">{p.id}</td>
                      <td className="px-4 py-3 text-white">{p.name}</td>
                      <td className="px-4 py-3">{p.category}</td>
                      <td className="px-4 py-3">{formatINR(p.price)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === "orders" && (
            <div className="overflow-hidden rounded-3xl border border-white/8">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead className="bg-navy-800/70 text-xs uppercase tracking-[0.14em] text-muted">
                  <tr>
                    <th className="px-4 py-3 font-medium">Order</th>
                    <th className="px-4 py-3 font-medium">Customer</th>
                    <th className="px-4 py-3 font-medium">Total</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {adminOrders.map((o) => (
                    <tr key={o.id} className="border-t border-white/8 bg-navy-900/40">
                      <td className="px-4 py-3 text-white">{o.id}</td>
                      <td className="px-4 py-3">{o.customer}</td>
                      <td className="px-4 py-3">{formatINR(o.total)}</td>
                      <td className="px-4 py-3">
                        <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs text-emerald-400">
                          {o.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === "partners" && (
            <div className="rounded-3xl border border-white/8 bg-navy-800/40 p-6">
              <p className="font-display text-3xl text-silver">Partner controls</p>
              <ul className="mt-4 space-y-2 text-sm text-muted">
                <li>• Configure Level 1 direct-referral cap (default 10)</li>
                <li>• Sequential unlock rules for Levels 2–6</li>
                <li>• Qualification criteria (pending client written sign-off)</li>
                <li>• Manual referral corrections with reason + audit log</li>
                <li>• Reward engine feature flag: OFF in this demo</li>
              </ul>
            </div>
          )}

          {tab === "withdrawals" && (
            <div className="overflow-hidden rounded-3xl border border-white/8">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="bg-navy-800/70 text-xs uppercase tracking-[0.14em] text-muted">
                  <tr>
                    <th className="px-4 py-3 font-medium">Request</th>
                    <th className="px-4 py-3 font-medium">Partner</th>
                    <th className="px-4 py-3 font-medium">Level</th>
                    <th className="px-4 py-3 font-medium">Date</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {adminWithdrawals.map((w) => (
                    <tr key={w.id} className="border-t border-white/8 bg-navy-900/40">
                      <td className="px-4 py-3 text-white">{w.id}</td>
                      <td className="px-4 py-3">{w.partner}</td>
                      <td className="px-4 py-3">{w.level}</td>
                      <td className="px-4 py-3 text-muted">{w.date}</td>
                      <td className="px-4 py-3">
                        <span className="rounded-full bg-gold-500/15 px-2.5 py-1 text-xs text-gold-400">
                          {w.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <button type="button" className="text-xs text-emerald-400 hover:underline">
                          Review
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
