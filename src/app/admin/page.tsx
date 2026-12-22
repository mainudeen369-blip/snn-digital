"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Boxes,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Settings2,
  ShoppingBag,
  Truck,
  Users,
} from "lucide-react";
import { FadeUp } from "@/components/Motion";
import { useStore } from "@/context/StoreContext";
import {
  formatINR,
  slugify,
  type Product,
  type StoreConfig,
} from "@/lib/store/schema";

const tabs = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "brand", label: "Brand", icon: Settings2 },
  { id: "products", label: "Products", icon: Boxes },
  { id: "orders", label: "Orders", icon: ShoppingBag },
  { id: "payments", label: "Payments", icon: CreditCard },
  { id: "shipping", label: "Shipping", icon: Truck },
  { id: "referral", label: "Referral", icon: Users },
] as const;

type TabId = (typeof tabs)[number]["id"];

const emptyProduct = (): Product => ({
  id: `sku-${Date.now().toString(36)}`,
  slug: `new-product-${Date.now().toString(36)}`,
  name: "New product",
  category: "Featured",
  price: 999,
  mrp: 1299,
  short: "Short description",
  description: "Full product description",
  specs: [],
  delivery: "3–5 business days",
  warranty: "As per seller policy",
  accent: "#C9A227",
  stock: 50,
  active: true,
});

export default function AdminPage() {
  const { refresh } = useStore();
  const [checking, setChecking] = useState(true);
  const [authed, setAuthed] = useState(false);
  const [usingDefaults, setUsingDefaults] = useState(false);
  const [driver, setDriver] = useState("file");
  const [paymentsReady, setPaymentsReady] = useState({
    razorpay: false,
    stripe: false,
    mock: true,
  });
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [tab, setTab] = useState<TabId>("overview");
  const [draft, setDraft] = useState<StoreConfig | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function loadSession() {
    const response = await fetch("/api/admin/session", { cache: "no-store" });
    const data = await response.json();
    setAuthed(Boolean(data.authenticated));
    setUsingDefaults(Boolean(data.usingDefaults));
    setDriver(data.driver || "file");
    setPaymentsReady(data.payments || paymentsReady);
    setChecking(false);
    if (data.authenticated) {
      const storeResponse = await fetch("/api/store", { cache: "no-store" });
      const store = await storeResponse.json();
      if (!storeResponse.ok) {
        setError(store.error || "Could not load store data from the database");
        setDraft(null);
        return;
      }
      const { meta: _meta, ...config } = store;
      setDraft(config);
    }
  }

  useEffect(() => {
    loadSession().catch(() => setChecking(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stats = useMemo(() => {
    if (!draft) return [];
    const paid = draft.orders.filter((order) => order.status !== "cancelled");
    return [
      { label: "Products", value: String(draft.products.length) },
      { label: "Active products", value: String(draft.products.filter((p) => p.active).length) },
      { label: "Orders", value: String(draft.orders.length) },
      {
        label: "Sales",
        value: formatINR(paid.reduce((sum, order) => sum + order.total, 0)),
      },
    ];
  }, [draft]);

  async function login(event: React.FormEvent) {
    event.preventDefault();
    setLoginError("");
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (!response.ok) {
        setLoginError("Invalid admin email or password");
        return;
      }
      await loadSession();
    } catch {
      setLoginError("Login failed. Please try again.");
    }
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    setAuthed(false);
    setDraft(null);
  }

  async function save() {
    if (!draft) return;
    setSaving(true);
    setError("");
    setMessage("");
    const response = await fetch("/api/store", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(draft),
    });
    const data = await response.json();
    setSaving(false);
    if (!response.ok) {
      setError(data.error || "Save failed");
      return;
    }
    setDraft(data);
    await refresh();
    setMessage("Saved. Storefront updated.");
  }

  function updateProduct(id: string, patch: Partial<Product>) {
    setDraft((current) =>
      current
        ? {
            ...current,
            products: current.products.map((product) =>
              product.id === id ? { ...product, ...patch } : product,
            ),
          }
        : current,
    );
  }

  if (checking) {
    return (
      <div className="section-pad text-center text-muted">Checking admin session...</div>
    );
  }

  if (!authed) {
    return (
      <div className="section-pad pt-10">
        <div className="container-x max-w-md">
          <FadeUp>
            <form onSubmit={login} className="rounded-[2rem] glass gold-border p-7">
              <p className="text-xs uppercase tracking-[0.16em] text-gold-400">Admin</p>
              <h1 className="mt-2 font-display text-4xl text-silver">Secure login</h1>
              <p className="mt-2 text-sm text-muted">
                Manage products, payments, shipping and website content.
              </p>
              <label className="mt-6 block text-sm">
                <span className="text-muted">Email</span>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-navy-950/70 px-3 py-2.5 outline-none focus:border-gold-500/50"
                />
              </label>
              <label className="mt-3 block text-sm">
                <span className="text-muted">Password</span>
                <input
                  required
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-navy-950/70 px-3 py-2.5 outline-none focus:border-gold-500/50"
                />
              </label>
              {loginError && <p className="mt-3 text-sm text-red-300">{loginError}</p>}
              <button type="submit" className="btn-gold mt-5 w-full">
                Login
              </button>
            </form>
          </FadeUp>
        </div>
      </div>
    );
  }

  if (!draft) {
    return (
      <div className="section-pad text-center">
        <p className="text-muted">
          {error || "Loading admin data..."}
        </p>
      </div>
    );
  }

  return (
    <div className="section-pad pt-10">
      <div className="container-x">
        <FadeUp>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-400">
                Admin console
              </p>
              <h1 className="mt-2 font-display text-5xl text-silver">Operations</h1>
              <p className="mt-3 max-w-2xl text-muted">
                Change products, prices, payment gateway and content without editing code.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={save} disabled={saving} className="btn-gold !py-2.5 text-sm">
                {saving ? "Saving..." : "Save changes"}
              </button>
              <button type="button" onClick={logout} className="btn-outline !py-2.5 text-sm">
                <LogOut size={14} /> Logout
              </button>
            </div>
          </div>
        </FadeUp>

        {usingDefaults && (
          <p className="mt-4 rounded-2xl border border-gold-500/30 bg-gold-500/10 px-4 py-3 text-sm text-gold-400">
            Admin is using default login secrets. Set ADMIN_EMAIL, ADMIN_PASSWORD and
            SESSION_SECRET in DigitalOcean.
          </p>
        )}
        {driver !== "postgres" && (
          <p className="mt-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-muted">
            Database is not connected yet. Add DATABASE_URL so Admin changes stay saved on
            DigitalOcean.
          </p>
        )}
        {message && <p className="mt-3 text-sm text-emerald-400">{message}</p>}
        {error && <p className="mt-3 text-sm text-red-300">{error}</p>}

        <div className="mt-8 flex flex-wrap gap-2">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm transition ${
                tab === item.id
                  ? "bg-gold-500 text-navy-950"
                  : "border border-white/10 bg-white/5 text-silver/80 hover:border-gold-500/40"
              }`}
            >
              <item.icon size={15} />
              {item.label}
            </button>
          ))}
        </div>

        <div className="mt-8">
          {tab === "overview" && (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {stats.map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-3xl border border-white/8 bg-navy-800/45 p-5"
                >
                  <p className="text-xs uppercase tracking-[0.14em] text-muted">{stat.label}</p>
                  <p className="mt-3 font-display text-4xl text-white">{stat.value}</p>
                </div>
              ))}
            </div>
          )}

          {tab === "brand" && (
            <div className="grid gap-4 md:grid-cols-2">
              {(
                [
                  ["name", "Brand name"],
                  ["tagline", "Tagline"],
                  ["heroHeadline", "Hero headline"],
                  ["heroSubline", "Hero subline"],
                  ["supportEmail", "Support email"],
                  ["supportPhone", "Support phone"],
                  ["footerBlurb", "Footer text"],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="block text-sm">
                  <span className="text-muted">{label}</span>
                  <input
                    value={draft.brand[key]}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        brand: { ...draft.brand, [key]: e.target.value },
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-white/10 bg-navy-950/70 px-3 py-2.5 outline-none focus:border-gold-500/50"
                  />
                </label>
              ))}
            </div>
          )}

          {tab === "products" && (
            <div className="space-y-4">
              <button
                type="button"
                className="btn-outline !py-2.5 text-sm"
                onClick={() =>
                  setDraft({ ...draft, products: [emptyProduct(), ...draft.products] })
                }
              >
                Add product
              </button>
              {draft.products.map((product) => (
                <div
                  key={product.id}
                  className="grid gap-3 rounded-3xl border border-white/8 bg-navy-800/40 p-5 md:grid-cols-2"
                >
                  <label className="text-sm">
                    <span className="text-muted">Name</span>
                    <input
                      value={product.name}
                      onChange={(e) =>
                        updateProduct(product.id, {
                          name: e.target.value,
                          slug: slugify(e.target.value) || product.slug,
                        })
                      }
                      className="mt-1 w-full rounded-xl border border-white/10 bg-navy-950/70 px-3 py-2.5"
                    />
                  </label>
                  <label className="text-sm">
                    <span className="text-muted">Category</span>
                    <input
                      value={product.category}
                      onChange={(e) => updateProduct(product.id, { category: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-white/10 bg-navy-950/70 px-3 py-2.5"
                    />
                  </label>
                  <label className="text-sm">
                    <span className="text-muted">Price</span>
                    <input
                      type="number"
                      value={product.price}
                      onChange={(e) =>
                        updateProduct(product.id, { price: Number(e.target.value) })
                      }
                      className="mt-1 w-full rounded-xl border border-white/10 bg-navy-950/70 px-3 py-2.5"
                    />
                  </label>
                  <label className="text-sm">
                    <span className="text-muted">MRP</span>
                    <input
                      type="number"
                      value={product.mrp}
                      onChange={(e) =>
                        updateProduct(product.id, { mrp: Number(e.target.value) })
                      }
                      className="mt-1 w-full rounded-xl border border-white/10 bg-navy-950/70 px-3 py-2.5"
                    />
                  </label>
                  <label className="text-sm">
                    <span className="text-muted">Stock</span>
                    <input
                      type="number"
                      value={product.stock}
                      onChange={(e) =>
                        updateProduct(product.id, { stock: Number(e.target.value) })
                      }
                      className="mt-1 w-full rounded-xl border border-white/10 bg-navy-950/70 px-3 py-2.5"
                    />
                  </label>
                  <label className="flex items-center gap-2 text-sm text-muted">
                    <input
                      type="checkbox"
                      checked={product.active}
                      onChange={(e) => updateProduct(product.id, { active: e.target.checked })}
                    />
                    Active on shop
                  </label>
                  <label className="text-sm md:col-span-2">
                    <span className="text-muted">Short description</span>
                    <input
                      value={product.short}
                      onChange={(e) => updateProduct(product.id, { short: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-white/10 bg-navy-950/70 px-3 py-2.5"
                    />
                  </label>
                  <button
                    type="button"
                    className="text-left text-sm text-red-300"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        products: draft.products.filter((entry) => entry.id !== product.id),
                      })
                    }
                  >
                    Delete product
                  </button>
                </div>
              ))}
            </div>
          )}

          {tab === "orders" && (
            <div className="overflow-hidden rounded-3xl border border-white/8">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="bg-navy-800/70 text-xs uppercase tracking-[0.14em] text-muted">
                  <tr>
                    <th className="px-4 py-3 font-medium">Order</th>
                    <th className="px-4 py-3 font-medium">Customer</th>
                    <th className="px-4 py-3 font-medium">Total</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {draft.orders.length === 0 && (
                    <tr>
                      <td className="px-4 py-6 text-muted" colSpan={4}>
                        No orders yet.
                      </td>
                    </tr>
                  )}
                  {draft.orders.map((order) => (
                    <tr key={order.id} className="border-t border-white/8 bg-navy-900/40">
                      <td className="px-4 py-3 text-white">{order.id}</td>
                      <td className="px-4 py-3">{order.customerName}</td>
                      <td className="px-4 py-3">{formatINR(order.total)}</td>
                      <td className="px-4 py-3">
                        <select
                          value={order.status}
                          onChange={async (e) => {
                            const status = e.target.value as typeof order.status;
                            await fetch(`/api/orders/${order.id}`, {
                              method: "PATCH",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ status }),
                            });
                            await loadSession();
                            await refresh();
                          }}
                          className="rounded-lg border border-white/10 bg-navy-950 px-2 py-1"
                        >
                          {[
                            "pending_payment",
                            "paid",
                            "processing",
                            "shipped",
                            "delivered",
                            "cancelled",
                            "refunded",
                          ].map((status) => (
                            <option key={status} value={status}>
                              {status}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === "payments" && (
            <div className="max-w-xl space-y-4 rounded-3xl border border-white/8 bg-navy-800/40 p-6">
              <label className="block text-sm">
                <span className="text-muted">Payment gateway</span>
                <select
                  value={draft.payment.provider}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      payment: {
                        ...draft.payment,
                        provider: e.target.value as StoreConfig["payment"]["provider"],
                      },
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-white/10 bg-navy-950/70 px-3 py-2.5"
                >
                  <option value="mock">Demo / mock</option>
                  <option value="razorpay">Razorpay</option>
                  <option value="stripe">Stripe</option>
                </select>
              </label>
              <label className="block text-sm">
                <span className="text-muted">Checkout label</span>
                <input
                  value={draft.payment.displayName}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      payment: { ...draft.payment, displayName: e.target.value },
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-white/10 bg-navy-950/70 px-3 py-2.5"
                />
              </label>
              <p className="text-sm text-muted">
                Razorpay keys in DigitalOcean: {paymentsReady.razorpay ? "ready" : "not added yet"}.
                Stripe keys: {paymentsReady.stripe ? "ready" : "not added yet"}. If keys are
                missing, checkout stays on demo payment.
              </p>
            </div>
          )}

          {tab === "shipping" && draft.shipping[0] && (
            <div className="max-w-xl space-y-4 rounded-3xl border border-white/8 bg-navy-800/40 p-6">
              <label className="block text-sm">
                <span className="text-muted">Label</span>
                <input
                  value={draft.shipping[0].label}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      shipping: [{ ...draft.shipping[0], label: e.target.value }],
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-white/10 bg-navy-950/70 px-3 py-2.5"
                />
              </label>
              <label className="block text-sm">
                <span className="text-muted">Fee</span>
                <input
                  type="number"
                  value={draft.shipping[0].fee}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      shipping: [{ ...draft.shipping[0], fee: Number(e.target.value) }],
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-white/10 bg-navy-950/70 px-3 py-2.5"
                />
              </label>
              <label className="block text-sm">
                <span className="text-muted">Free shipping above</span>
                <input
                  type="number"
                  value={draft.shipping[0].freeAbove ?? 0}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      shipping: [
                        { ...draft.shipping[0], freeAbove: Number(e.target.value) },
                      ],
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-white/10 bg-navy-950/70 px-3 py-2.5"
                />
              </label>
            </div>
          )}

          {tab === "referral" && (
            <div className="max-w-xl space-y-4 rounded-3xl border border-white/8 bg-navy-800/40 p-6">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={draft.referral.enabled}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      referral: { ...draft.referral, enabled: e.target.checked },
                    })
                  }
                />
                Show Referral Earning Program
              </label>
              <label className="block text-sm">
                <span className="text-muted">Level 1 direct referral cap</span>
                <input
                  type="number"
                  value={draft.referral.level1Cap}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      referral: {
                        ...draft.referral,
                        level1Cap: Number(e.target.value),
                      },
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-white/10 bg-navy-950/70 px-3 py-2.5"
                />
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={draft.referral.rewardsEnabled}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      referral: {
                        ...draft.referral,
                        rewardsEnabled: e.target.checked,
                      },
                    })
                  }
                />
                Enable rewards (keep off until written approval)
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={draft.referral.withdrawalsEnabled}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      referral: {
                        ...draft.referral,
                        withdrawalsEnabled: e.target.checked,
                      },
                    })
                  }
                />
                Enable withdrawal requests
              </label>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
