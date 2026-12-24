"use client";

import Link from "next/link";
import { Minus, Plus, Trash2 } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useStore } from "@/context/StoreContext";
import { FadeUp } from "@/components/Motion";
import { ProductPhoto } from "@/components/ProductPhoto";
import { formatINR } from "@/lib/store/schema";

export default function CartPage() {
  const { items, subtotal, setQty, remove, clear } = useCart();
  const { config } = useStore();

  return (
    <div className="section-pad pt-10">
      <div className="container-x max-w-4xl">
        <FadeUp>
          <h1 className="font-display text-5xl text-silver">{config.content.cartTitle}</h1>
          <p className="mt-2 text-muted">{config.content.cartSubtitle}</p>
        </FadeUp>

        {items.length === 0 ? (
          <div className="mt-12 rounded-3xl glass gold-border p-10 text-center">
            <p className="text-muted">{config.content.cartEmpty}</p>
            <Link href="/shop" className="btn-gold mt-6 inline-flex">
              Browse products
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid gap-6 lg:grid-cols-[1.4fr_0.8fr]">
            <div className="space-y-3">
              {items.map((item) => (
                <div
                  key={item.product.id}
                  className="flex flex-col gap-4 rounded-2xl border border-white/8 bg-navy-800/40 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-4">
                    {item.product.images?.[0] && (
                      <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-navy-950">
                        <ProductPhoto src={item.product.images[0]} alt="" />
                      </div>
                    )}
                    <div>
                      <p className="font-medium text-white">{item.product.name}</p>
                      <p className="text-sm text-muted">{formatINR(item.product.price)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      className="rounded-full border border-white/15 p-2"
                      onClick={() => setQty(item.product.id, item.qty - 1)}
                    >
                      <Minus size={14} />
                    </button>
                    <span className="w-6 text-center">{item.qty}</span>
                    <button
                      type="button"
                      className="rounded-full border border-white/15 p-2"
                      onClick={() => setQty(item.product.id, item.qty + 1)}
                    >
                      <Plus size={14} />
                    </button>
                    <button
                      type="button"
                      className="ml-2 rounded-full border border-red-400/30 p-2 text-red-300"
                      onClick={() => remove(item.product.id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="h-fit rounded-3xl glass gold-border p-6">
              <p className="text-sm uppercase tracking-[0.16em] text-gold-400">Summary</p>
              <div className="mt-4 flex justify-between text-sm">
                <span className="text-muted">Subtotal</span>
                <span className="font-semibold text-white">{formatINR(subtotal)}</span>
              </div>
              <p className="mt-2 text-xs text-muted">{config.content.cartNote}</p>
              <Link href="/checkout" className="btn-gold mt-6 w-full">
                Checkout
              </Link>
              <button
                type="button"
                onClick={clear}
                className="btn-outline mt-3 w-full !py-2.5 text-sm"
              >
                Clear cart
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
