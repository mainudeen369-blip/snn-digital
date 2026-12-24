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
  const auth = { ...defaultStore.auth, ...asRecord(incoming.auth) };
  const referralIncoming = asRecord(incoming.referral);
  const contentIncoming = asRecord(incoming.content);
  const partnerIncoming = asRecord(incoming.partnerPreview);

  const products = asArray(incoming.products, defaultStore.products).map((product) => ({
    stock: 100,
    active: true,
    featured: false,
    specs: [],
    images: [],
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
    auth,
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
    members: asArray(incoming.members, []).map((member) => ({
      age: 0,
      gender: "",
      location: "",
      phone: "",
      phoneVerified: false,
      udid: "",
      ...asRecord(member),
    })),
    attributions: asArray(incoming.attributions, []),
    payoutRequests: asArray(incoming.payoutRequests, []),
    leadPool: asArray(incoming.leadPool, []),
    leadRequests: asArray<Record<string, unknown>>(incoming.leadRequests, []).map((request) => ({
      ...request,
      // Older records used "fulfilled" for the same finished state as "paid".
      status: request.status === "fulfilled" ? "paid" : request.status,
    })),
    notifications: asArray(incoming.notifications, []),
  };

  return StoreConfigSchema.parse(merged);
}

function stripMemberSecrets(config: StoreConfig): StoreConfig {
  return {
    ...config,
    members: config.members.map((member) => ({
      ...member,
      passwordHash: "",
      passwordSalt: "",
    })),
  };
}

export function publicStoreView(config: StoreConfig): StoreConfig {
  return {
    ...config,
    orders: [],
    members: [],
    attributions: [],
    payoutRequests: [],
    leadPool: [],
    leadRequests: [],
    notifications: [],
  };
}

export function adminStoreView(config: StoreConfig): StoreConfig {
  return {
    ...stripMemberSecrets(config),
    notifications: config.notifications.filter((entry) => entry.audience === "admin"),
  };
}

export function preservePrivateCollections(
  current: StoreConfig,
  incoming: StoreConfig,
): StoreConfig {
  return {
    ...incoming,
    members: current.members,
    attributions: current.attributions,
    payoutRequests: current.payoutRequests,
    leadPool: current.leadPool,
    leadRequests: current.leadRequests,
    notifications: current.notifications,
  };
}
