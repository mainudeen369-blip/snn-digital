"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { normalizeStore } from "@/lib/store/normalize";
import { defaultStore } from "@/lib/store/seed";
import type { Product, StoreConfig } from "@/lib/store/schema";

type StoreMeta = {
  driver?: string;
  payments?: { razorpay: boolean; stripe: boolean; mock: boolean };
};

type StoreContextValue = {
  config: StoreConfig;
  meta: StoreMeta;
  ready: boolean;
  refresh: () => Promise<void>;
  activeProducts: Product[];
};

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<StoreConfig>(defaultStore);
  const [meta, setMeta] = useState<StoreMeta>({});
  const [ready, setReady] = useState(false);

  const refresh = useCallback(async () => {
    const response = await fetch("/api/store", { cache: "no-store" });
    if (!response.ok) return;
    const data = (await response.json()) as StoreConfig & { meta?: StoreMeta };
    const { meta: nextMeta, ...store } = data;
    setConfig(normalizeStore(store));
    setMeta(nextMeta ?? {});
    setReady(true);
  }, []);

  useEffect(() => {
    refresh().catch(() => setReady(true));
  }, [refresh]);

  const value = useMemo<StoreContextValue>(
    () => ({
      config,
      meta,
      ready,
      refresh,
      activeProducts: config.products.filter((product) => product.active),
    }),
    [config, meta, ready, refresh],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const context = useContext(StoreContext);
  if (!context) throw new Error("useStore must be used within StoreProvider");
  return context;
}
