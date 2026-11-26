"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { ProductCard } from "@/components/ProductCard";
import { FadeUp } from "@/components/Motion";
import { products } from "@/lib/data";

const categories = ["All", ...Array.from(new Set(products.map((p) => p.category)))];

export default function ShopPage() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");

  const filtered = useMemo(() => {
    return products.filter((p) => {
      const matchesCategory = category === "All" || p.category === category;
      const q = query.trim().toLowerCase();
      const matchesQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.short.toLowerCase().includes(q);
      return matchesCategory && matchesQuery;
    });
  }, [query, category]);

  return (
    <div className="section-pad pt-10">
      <div className="container-x">
        <FadeUp>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-400">
            Catalogue
          </p>
          <h1 className="mt-2 font-display text-5xl text-silver">Shop</h1>
          <p className="mt-3 max-w-xl text-muted">
            Demo product catalogue with searchable categories. Initial featured
            purchase discussed at ₹2,499 — final SKU details pending client
            confirmation.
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
