import { z } from "zod";

export const STORE_SCHEMA_VERSION = 1 as const;

export const ProductSchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  category: z.string(),
  price: z.number().min(0),
  mrp: z.number().min(0),
  short: z.string(),
  description: z.string(),
  specs: z.array(z.string()).default([]),
  delivery: z.string().default("3–5 business days"),
  warranty: z.string().default("As per seller policy"),
  badge: z.string().optional(),
  accent: z.string().default("#C9A227"),
  stock: z.number().int().min(0).default(100),
  active: z.boolean().default(true),
});

export const BrandSchema = z.object({
  name: z.string().min(1),
  tagline: z.string().default("Shop. Refer. Earn. Grow."),
  logoUrl: z.string().default("/snn-logo.jpeg"),
  supportEmail: z.string().default("support@snndigital.demo"),
  supportPhone: z.string().default(""),
  heroHeadline: z.string().default("SNN DIGITAL"),
  heroSubline: z
    .string()
    .default("Shop. Refer. Earn. Grow. — premium retail with a trusted referral journey."),
  footerBlurb: z.string().default(""),
});

export const PaymentConfigSchema = z.object({
  provider: z.enum(["mock", "razorpay", "stripe"]).default("mock"),
  displayName: z.string().default("Secure Checkout"),
  testMode: z.boolean().default(true),
});

export const ShippingRuleSchema = z.object({
  id: z.string(),
  label: z.string(),
  fee: z.number().min(0),
  eta: z.string().default("3–5 business days"),
  freeAbove: z.number().optional(),
});

export const ReferralConfigSchema = z.object({
  enabled: z.boolean().default(true),
  programName: z.string().default("Referral Earning Program"),
  level1Cap: z.number().int().min(1).default(10),
  rewardsEnabled: z.boolean().default(false),
  withdrawalsEnabled: z.boolean().default(false),
  disclaimer: z
    .string()
    .default(
      "People counts only. No earning amounts. Rewards require written policy and legal review.",
    ),
  levels: z
    .array(
      z.object({
        level: z.number().int().min(1).max(6),
        people: z.string(),
        label: z.string(),
      }),
    )
    .default([]),
});

export const OrderItemSchema = z.object({
  productId: z.string(),
  name: z.string(),
  price: z.number(),
  qty: z.number().int().min(1),
});

export const OrderSchema = z.object({
  id: z.string(),
  createdAt: z.string(),
  customerName: z.string(),
  customerEmail: z.string(),
  customerPhone: z.string().optional(),
  address: z.string().optional(),
  items: z.array(OrderItemSchema),
  subtotal: z.number(),
  shipping: z.number(),
  total: z.number(),
  status: z.enum([
    "pending_payment",
    "paid",
    "processing",
    "shipped",
    "delivered",
    "cancelled",
    "refunded",
  ]),
  paymentProvider: z.string(),
  paymentRef: z.string().optional(),
});

export const StoreConfigSchema = z.object({
  schemaVersion: z.literal(STORE_SCHEMA_VERSION),
  updatedAt: z.string(),
  brand: BrandSchema,
  payment: PaymentConfigSchema,
  shipping: z.array(ShippingRuleSchema),
  products: z.array(ProductSchema),
  referral: ReferralConfigSchema,
  orders: z.array(OrderSchema).default([]),
});

export type Product = z.infer<typeof ProductSchema>;
export type Order = z.infer<typeof OrderSchema>;
export type StoreConfig = z.infer<typeof StoreConfigSchema>;
export type PaymentConfig = z.infer<typeof PaymentConfigSchema>;

export function formatINR(n: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);
}

export function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}
