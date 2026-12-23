"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useStore } from "@/context/StoreContext";
import type { Product } from "@/lib/store/schema";

export type CartItem = {
  product: Product;
  qty: number;
};

type CartContextValue = {
  items: CartItem[];
  count: number;
  subtotal: number;
  ready: boolean;
  add: (product: Product, qty?: number) => void;
  remove: (id: string) => void;
  setQty: (id: string, qty: number) => void;
  clear: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "snn-demo-cart";

export function CartProvider({ children }: { children: ReactNode }) {
  const { config, ready: storeReady } = useStore();
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setItems(JSON.parse(raw) as CartItem[]);
    } catch {
      /* ignore */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, ready]);

  useEffect(() => {
    if (!ready || !storeReady) return;
    setItems((prev) =>
      prev
        .map((item) => {
          const live = config.products.find(
            (product) => product.id === item.product.id && product.active,
          );
          if (!live) return null;
          const qty = Math.min(item.qty, Math.max(live.stock, 0));
          if (qty <= 0) return null;
          return { product: live, qty };
        })
        .filter((item): item is CartItem => Boolean(item)),
    );
  }, [config.products, ready, storeReady]);

  const value = useMemo<CartContextValue>(() => {
    const count = items.reduce((n, i) => n + i.qty, 0);
    const subtotal = items.reduce((n, i) => n + i.product.price * i.qty, 0);

    return {
      items,
      count,
      subtotal,
      ready,
      add: (product, qty = 1) => {
        setItems((prev) => {
          const existing = prev.find((i) => i.product.id === product.id);
          if (existing) {
            return prev.map((i) =>
              i.product.id === product.id
                ? { ...i, product, qty: Math.min(i.qty + qty, Math.max(product.stock, 1)) }
                : i,
            );
          }
          return [...prev, { product, qty: Math.min(qty, Math.max(product.stock, 1)) }];
        });
      },
      remove: (id) => setItems((prev) => prev.filter((i) => i.product.id !== id)),
      setQty: (id, qty) => {
        if (qty <= 0) {
          setItems((prev) => prev.filter((i) => i.product.id !== id));
          return;
        }
        setItems((prev) =>
          prev.map((i) => (i.product.id === id ? { ...i, qty } : i)),
        );
      },
      clear: () => setItems([]),
    };
  }, [items, ready]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
