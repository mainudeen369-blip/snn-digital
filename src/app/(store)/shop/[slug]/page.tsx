"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, ShieldCheck, Truck } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useStore } from "@/context/StoreContext";
import { FadeUp } from "@/components/Motion";
import { ProductPhoto } from "@/components/ProductPhoto";
import { formatINR, type Product } from "@/lib/store/schema";

function ProductHeading({ product }: { product: Product }) {
  return (
    <div>
      {product.badge && (
        <span className="rounded-full bg-gold-500/20 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-gold-400">
          {product.badge}
        </span>
      )}
      <p className="mt-4 text-xs uppercase tracking-[0.18em] text-muted">{product.category}</p>
      <h1 className="mt-2 font-display text-5xl text-white">{product.name}</h1>
    </div>
  );
}

export default function ProductDetailPage() {
  const params = useParams<{ slug: string }>();
  const { activeProducts } = useStore();
  const product = activeProducts.find((entry) => entry.slug === params.slug);
  const { add } = useCart();
  const [selected, setSelected] = useState(0);
  const images = product?.images ?? [];
  const activeImage = images[selected] ?? images[0];

  if (!product) {
    return (
      <div className="section-pad text-center">
        <p className="text-muted">Product not found.</p>
        <Link href="/shop" className="btn-outline mt-6 inline-flex">
          Back to shop
        </Link>
      </div>
    );
  }

  return (
    <div className="section-pad pt-10">
      <div className="container-x">
        <Link
          href="/shop"
          className="inline-flex items-center gap-2 text-sm text-muted hover:text-gold-400"
        >
          <ArrowLeft size={16} /> Back to shop
        </Link>

        <div className="mt-8 grid gap-8 lg:grid-cols-2">
          <FadeUp>
            {activeImage ? (
              <div className="space-y-3">
                <div className="relative aspect-square overflow-hidden rounded-[2rem] gold-border bg-navy-950">
                  <ProductPhoto src={activeImage} alt={product.name} />
                </div>
                {images.length > 1 && (
                  <div className="flex flex-wrap gap-3">
                    {images.map((src, index) => (
                      <button
                        key={src}
                        type="button"
                        onClick={() => setSelected(index)}
                        aria-label={`Show photo ${index + 1}`}
                        aria-pressed={src === activeImage}
                        className={`relative h-20 w-20 overflow-hidden rounded-2xl border bg-navy-950 ${
                          src === activeImage ? "border-gold-500" : "border-white/10"
                        }`}
                      >
                        <ProductPhoto src={src} alt="" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div
                className="relative flex min-h-[360px] items-end overflow-hidden rounded-[2rem] gold-border p-8"
                style={{
                  background: `radial-gradient(circle at 70% 20%, ${product.accent}66, transparent 40%), linear-gradient(160deg, #1a2f52, #050a16)`,
                }}
              >
                <div className="absolute right-8 top-8 font-display text-8xl opacity-20 text-white">
                  ₹
                </div>
                <ProductHeading product={product} />
              </div>
            )}
          </FadeUp>

          <FadeUp delay={0.1}>
            <div className="space-y-6">
              {activeImage && <ProductHeading product={product} />}
              <div>
                <div className="flex items-end gap-3">
                  <p className="text-3xl font-semibold text-white">
                    {formatINR(product.price)}
                  </p>
                  <p className="pb-1 text-muted line-through">{formatINR(product.mrp)}</p>
                </div>
                <p className="mt-4 leading-relaxed text-silver/80">{product.description}</p>
              </div>

              <ul className="grid gap-2 sm:grid-cols-2">
                {product.specs.map((spec) => (
                  <li
                    key={spec}
                    className="rounded-xl border border-white/8 bg-navy-800/40 px-4 py-3 text-sm text-silver/85"
                  >
                    {spec}
                  </li>
                ))}
              </ul>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex items-start gap-3 rounded-2xl border border-white/8 p-4">
                  <Truck className="mt-0.5 text-emerald-400" size={18} />
                  <div>
                    <p className="text-sm font-medium text-white">Delivery</p>
                    <p className="text-sm text-muted">{product.delivery}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 rounded-2xl border border-white/8 p-4">
                  <ShieldCheck className="mt-0.5 text-gold-400" size={18} />
                  <div>
                    <p className="text-sm font-medium text-white">Warranty</p>
                    <p className="text-sm text-muted">{product.warranty}</p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <button type="button" onClick={() => add(product)} className="btn-gold">
                  Add to cart
                </button>
                <Link href="/cart" className="btn-outline">
                  Go to cart
                </Link>
              </div>
            </div>
          </FadeUp>
        </div>
      </div>
    </div>
  );
}
