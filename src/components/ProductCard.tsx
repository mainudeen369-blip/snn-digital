"use client";

import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import type { Product } from "@/lib/store/schema";
import { formatINR } from "@/lib/store/schema";
import { useCart } from "@/context/CartContext";
import { ProductPhoto } from "@/components/ProductPhoto";

export function ProductCard({ product, index = 0 }: { product: Product; index?: number }) {
  const { add } = useCart();

  return (
    <article
      className="group relative overflow-hidden rounded-3xl glass gold-border transition duration-500 hover:-translate-y-1"
      style={{ animationDelay: `${index * 80}ms` }}
    >
      {product.images?.[0] ? (
        <Link href={`/shop/${product.slug}`} className="relative block aspect-[4/3] overflow-hidden bg-navy-950">
          <ProductPhoto src={product.images[0]} alt={product.name} />
          {product.badge && (
            <span className="absolute left-4 top-4 rounded-full bg-navy-950/80 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-gold-400">
              {product.badge}
            </span>
          )}
        </Link>
      ) : (
        <div
          className="relative flex aspect-[4/3] items-end overflow-hidden p-5"
          style={{
            background: `radial-gradient(circle at 70% 20%, ${product.accent}55, transparent 45%), linear-gradient(160deg, #12203a, #0a1628)`,
          }}
        >
          <div className="absolute right-4 top-4 h-24 w-24 rounded-full opacity-40 blur-2xl" style={{ background: product.accent }} />
          <div className="relative z-10">
            {product.badge && (
              <span className="mb-2 inline-block rounded-full bg-gold-500/20 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-gold-400">
                {product.badge}
              </span>
            )}
            <p className="text-xs uppercase tracking-[0.16em] text-muted">{product.category}</p>
          </div>
          <div
            className="absolute bottom-3 right-4 font-display text-5xl font-semibold opacity-20 transition duration-500 group-hover:opacity-35"
            style={{ color: product.accent }}
          >
            ₹
          </div>
        </div>
      )}

      <div className="space-y-3 p-5">
        <Link href={`/shop/${product.slug}`} className="block">
          <h3 className="font-display text-2xl leading-tight text-silver transition group-hover:text-gold-400">
            {product.name}
          </h3>
          <p className="mt-2 line-clamp-2 text-sm text-muted">{product.short}</p>
        </Link>
        <div className="flex items-end justify-between gap-3 pt-1">
          <div>
            <p className="text-lg font-semibold text-white">{formatINR(product.price)}</p>
            <p className="text-xs text-muted line-through">{formatINR(product.mrp)}</p>
          </div>
          <button
            type="button"
            onClick={() => add(product)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-emerald-500 text-white shadow-lg shadow-emerald-500/25 transition hover:scale-105"
            aria-label={`Add ${product.name} to cart`}
          >
            <ShoppingBag size={18} />
          </button>
        </div>
      </div>
    </article>
  );
}
