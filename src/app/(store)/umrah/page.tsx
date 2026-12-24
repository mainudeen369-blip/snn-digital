"use client";

import Link from "next/link";
import { FadeUp } from "@/components/Motion";
import { ProductPhoto } from "@/components/ProductPhoto";
import { useStore } from "@/context/StoreContext";
import { formatINR } from "@/lib/store/schema";

export default function UmrahPage() {
  const { config, activeProducts } = useStore();
  const packages = activeProducts.filter((product) =>
    product.category.toLowerCase().includes("umrah"),
  );

  return (
    <div className="section-pad pt-10">
      <div className="container-x space-y-8">
        <FadeUp>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-400">
            Umrah packages
          </p>
          <h1 className="mt-2 font-display text-5xl text-silver">Refer an Umrah package</h1>
          <p className="mt-4 max-w-2xl text-muted">
            Share your referral code or link. When someone registers with it, the referral
            is tracked on your partner dashboard. After {config.referral.level1Cap} qualified
            referrals, your reward can unlock. Admin reviews and processes payment.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/login" className="btn-gold">
              Register with a referral code
            </Link>
            <Link href="/partner" className="btn-outline">
              Open partner dashboard
            </Link>
          </div>
        </FadeUp>

        <div className="grid gap-4 md:grid-cols-2">
          {packages.length === 0 && (
            <div className="rounded-[2rem] border border-white/8 bg-navy-800/35 p-6 text-muted">
              Umrah packages will appear here after Admin adds a product in the Umrah
              category.
            </div>
          )}
          {packages.map((product) => (
            <Link
              key={product.id}
              href={`/shop/${product.slug}`}
              className="rounded-[2rem] border border-white/8 bg-navy-800/40 p-6"
            >
              {product.images?.[0] && (
                <div className="relative mb-4 aspect-[4/3] overflow-hidden rounded-2xl bg-navy-950">
                  <ProductPhoto src={product.images[0]} alt={product.name} />
                </div>
              )}
              <p className="text-xs uppercase tracking-[0.16em] text-gold-400">{product.category}</p>
              <h2 className="mt-2 font-display text-3xl text-white">{product.name}</h2>
              <p className="mt-2 text-sm text-muted">{product.short}</p>
              <p className="mt-4 font-semibold text-white">{formatINR(product.price)}</p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
