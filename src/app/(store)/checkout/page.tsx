"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useCart } from "@/context/CartContext";
import { useStore } from "@/context/StoreContext";
import { FadeUp } from "@/components/Motion";
import { payWithRazorpay } from "@/lib/razorpay-client";
import { formatINR, shippingAmount } from "@/lib/store/schema";

export default function CheckoutPage() {
  const { items, subtotal, clear } = useCart();
  const { config, meta } = useStore();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [shippingRuleId, setShippingRuleId] = useState(config.shipping[0]?.id || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [orderId, setOrderId] = useState("");

  const shippingRule =
    config.shipping.find((rule) => rule.id === shippingRuleId) || config.shipping[0];
  const shipping = useMemo(
    () => shippingAmount(shippingRule, subtotal),
    [shippingRule, subtotal],
  );

  const providerLabel =
    config.payment.provider === "razorpay" && meta.payments?.razorpay
      ? "Razorpay"
      : config.payment.provider === "stripe" && meta.payments?.stripe
        ? "Stripe"
        : config.payment.displayName || "Demo payment";

  async function placeOrder(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: name,
          customerEmail: email,
          customerPhone: phone,
          address,
          shippingRuleId: shippingRule?.id,
          items: items.map((item) => ({
            productId: item.product.id,
            qty: item.qty,
          })),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Checkout failed");
      if (data.payment?.provider === "razorpay") {
        try {
          const result = await payWithRazorpay({
            keyId: data.payment.keyId,
            orderId: data.payment.razorpayOrderId,
            amount: data.payment.amount,
            name: config.brand.name,
            description: data.order.id,
            prefill: { name, email, contact: phone },
          });
          const verify = await fetch("/api/checkout/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ orderId: data.order.id, ...result }),
          });
          const verified = await verify.json();
          if (!verify.ok) throw new Error(verified.error || "Payment could not be verified");
        } catch (err) {
          const reason = err instanceof Error ? err.message : "Payment failed";
          throw new Error(
            `${reason}. Order ${data.order.id} is saved as awaiting payment; place the order again to retry.`,
          );
        }
      }
      clear();
      setOrderId(data.order.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Checkout failed");
    } finally {
      setBusy(false);
    }
  }

  if (orderId) {
    return (
      <div className="section-pad pt-10">
        <div className="container-x max-w-lg rounded-[2rem] glass gold-border p-8 text-center">
          <p className="text-xs uppercase tracking-[0.16em] text-emerald-400">Order confirmed</p>
          <h1 className="mt-3 font-display text-4xl text-silver">{orderId}</h1>
          <p className="mt-3 text-muted">
            Payment recorded through {providerLabel}. Sign in with {email || "your checkout email"} to
            see this order.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/login" className="btn-gold">
              View orders
            </Link>
            <Link href="/shop" className="btn-outline">
              Continue shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="section-pad text-center">
        <p className="text-muted">{config.content.checkoutEmpty}</p>
        <Link href="/shop" className="btn-gold mt-6 inline-flex">
          Browse products
        </Link>
      </div>
    );
  }

  return (
    <div className="section-pad pt-10">
      <div className="container-x grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        <FadeUp>
          <h1 className="font-display text-5xl text-silver">{config.content.checkoutTitle}</h1>
          <p className="mt-2 text-muted">
            Paying with <span className="text-white">{providerLabel}</span>. Gateway
            can be changed from Admin.
          </p>
          <form onSubmit={placeOrder} className="mt-8 space-y-3">
            <label className="block text-sm">
              <span className="text-muted">Full name</span>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/10 bg-navy-950/70 px-3 py-2.5 outline-none focus:border-gold-500/50"
              />
            </label>
            <label className="block text-sm">
              <span className="text-muted">Email</span>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/10 bg-navy-950/70 px-3 py-2.5 outline-none focus:border-gold-500/50"
              />
            </label>
            <label className="block text-sm">
              <span className="text-muted">Mobile</span>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/10 bg-navy-950/70 px-3 py-2.5 outline-none focus:border-gold-500/50"
              />
            </label>
            <label className="block text-sm">
              <span className="text-muted">Delivery address</span>
              <textarea
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="mt-1 min-h-24 w-full rounded-xl border border-white/10 bg-navy-950/70 px-3 py-2.5 outline-none focus:border-gold-500/50"
              />
            </label>
            {config.shipping.length > 0 && (
              <label className="block text-sm">
                <span className="text-muted">Shipping method</span>
                <select
                  value={shippingRule?.id || ""}
                  onChange={(e) => setShippingRuleId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-navy-950/70 px-3 py-2.5 outline-none focus:border-gold-500/50"
                >
                  {config.shipping.map((rule) => (
                    <option key={rule.id} value={rule.id}>
                      {rule.label} · {rule.eta} ·{" "}
                      {shippingAmount(rule, subtotal) === 0
                        ? "Free"
                        : formatINR(rule.fee)}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {error && <p className="text-sm text-red-300">{error}</p>}
            <button type="submit" disabled={busy} className="btn-gold w-full">
              {busy ? "Placing order..." : `Pay ${formatINR(subtotal + shipping)}`}
            </button>
          </form>
        </FadeUp>

        <FadeUp delay={0.08}>
          <div className="rounded-[2rem] glass gold-border p-6">
            <p className="text-sm uppercase tracking-[0.16em] text-gold-400">Order summary</p>
            <div className="mt-4 space-y-3">
              {items.map((item) => (
                <div key={item.product.id} className="flex justify-between gap-3 text-sm">
                  <span>
                    {item.product.name} × {item.qty}
                  </span>
                  <span>{formatINR(item.product.price * item.qty)}</span>
                </div>
              ))}
            </div>
            <div className="mt-5 space-y-2 border-t border-white/10 pt-4 text-sm">
              <div className="flex justify-between text-muted">
                <span>Subtotal</span>
                <span>{formatINR(subtotal)}</span>
              </div>
              <div className="flex justify-between text-muted">
                <span>{shippingRule?.label || "Shipping"}</span>
                <span>{shipping === 0 ? "Free" : formatINR(shipping)}</span>
              </div>
              {shippingRule?.eta && (
                <div className="flex justify-between text-muted">
                  <span>Delivery estimate</span>
                  <span>{shippingRule.eta}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-semibold text-white">
                <span>Total</span>
                <span>{formatINR(subtotal + shipping)}</span>
              </div>
            </div>
          </div>
        </FadeUp>
      </div>
    </div>
  );
}
