"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { ProductCard } from "@/components/ProductCard";
import { FadeUp } from "@/components/Motion";
import { useStore } from "@/context/StoreContext";

export default function ShopPage() {
  const { activeProducts } = useStore();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const categories = [
    "All",
    ...Array.from(new Set(activeProducts.map((product) => product.category))),
  ];

  const filtered = useMemo(() => {
    return activeProducts.filter((product) => {
      const matchesCategory = category === "All" || product.category === category;
      const q = query.trim().toLowerCase();
      const matchesQuery =
        !q ||
        product.name.toLowerCase().includes(q) ||
        product.short.toLowerCase().includes(q);
      return matchesCategory && matchesQuery;
    });
  }, [activeProducts, query, category]);

  return (
    <div className="section-pad pt-10">
      <div className="container-x">
        <FadeUp>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-400">
            Catalogue
          </p>
          <h1 className="mt-2 font-display text-5xl text-silver">Shop</h1>
          <p className="mt-3 max-w-xl text-muted">
            Live product catalogue. Prices, stock and availability are managed
            from Admin.
          </p>
        </FadeUp>

        <div className="mt-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="relative max-w-md flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" size={18} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search products..."
              className="w-full rounded-full border border-white/10 bg-navy-800/50 py-3 pl-11 pr-4 text-sm outline-none ring-gold-500/40 placeholder:text-muted focus:ring-2"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                className={`rounded-full px-4 py-2 text-sm transition ${
                  category === c
                    ? "bg-gold-500 text-navy-950"
                    : "border border-white/10 bg-white/5 text-silver/80 hover:border-gold-500/40"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((product, i) => (
            <FadeUp key={product.id} delay={i * 0.05}>
              <ProductCard product={product} index={i} />
            </FadeUp>
          ))}
        </div>

        {filtered.length === 0 && (
          <p className="mt-16 text-center text-muted">No products match your search.</p>
        )}
      </div>
    </div>
  );
}
