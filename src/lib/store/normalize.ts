import { defaultStore } from "./seed";
import {
  STORE_SCHEMA_VERSION,
  StoreConfigSchema,
  type StoreConfig,
} from "./schema";

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : {};
}

function asArray<T>(value: unknown, fallback: T[]): T[] {
  return Array.isArray(value) ? (value as T[]) : fallback;
}

export function normalizeStore(value: unknown): StoreConfig {
  const incoming = asRecord(value);
  const brand = { ...defaultStore.brand, ...asRecord(incoming.brand) };
  const payment = { ...defaultStore.payment, ...asRecord(incoming.payment) };
  const referralIncoming = asRecord(incoming.referral);
  const contentIncoming = asRecord(incoming.content);
  const partnerIncoming = asRecord(incoming.partnerPreview);

  const products = asArray(incoming.products, defaultStore.products).map((product) => ({
    stock: 100,
    active: true,
    featured: false,
    specs: [],
    ...asRecord(product),
  }));

  const merged = {
    schemaVersion: STORE_SCHEMA_VERSION,
    updatedAt:
      typeof incoming.updatedAt === "string"
        ? incoming.updatedAt
        : new Date().toISOString(),
    brand,
    payment,
    shipping: asArray(incoming.shipping, defaultStore.shipping),
    products,
    referral: {
      ...defaultStore.referral,
      ...referralIncoming,
      sequentialUnlock:
        typeof referralIncoming.sequentialUnlock === "boolean"
          ? referralIncoming.sequentialUnlock
          : defaultStore.referral.sequentialUnlock,
      principles: asArray(
        referralIncoming.principles,
        defaultStore.referral.principles,
      ),
      levels: asArray(referralIncoming.levels, defaultStore.referral.levels),
    },
    content: {
      ...defaultStore.content,
      ...contentIncoming,
      homeSteps: asArray(contentIncoming.homeSteps, defaultStore.content.homeSteps),
    },
    partnerPreview: {
      ...defaultStore.partnerPreview,
      ...partnerIncoming,
      referrals: asArray(
        partnerIncoming.referrals,
        defaultStore.partnerPreview.referrals,
      ),
    },
    orders: asArray(incoming.orders, []),
  };

  return StoreConfigSchema.parse(merged);
}

export function publicStoreView(config: StoreConfig): Omit<StoreConfig, "orders"> & {
  orders: [];
} {
  return {
    ...config,
    orders: [],
  };
}
