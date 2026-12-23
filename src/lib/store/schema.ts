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
  featured: z.boolean().default(false),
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

export const ReferralLevelSchema = z.object({
  level: z.number().int().min(1).max(6),
  people: z.string(),
  label: z.string(),
});

export const ReferralConfigSchema = z.object({
  enabled: z.boolean().default(true),
  programName: z.string().default("Referral Earning Program"),
  level1Cap: z.number().int().min(1).default(10),
  sequentialUnlock: z.boolean().default(true),
  rewardsEnabled: z.boolean().default(false),
  withdrawalsEnabled: z.boolean().default(false),
  disclaimer: z
    .string()
    .default(
      "People counts only. No earning amounts. Rewards require written policy and legal review.",
    ),
  headline: z.string().default("Grow with clarity and trust"),
  intro: z
    .string()
    .default(
      "Shopping stays a genuine retail experience. Partners who opt in get referral tracking, six-level progress, and eligible withdrawal requests — with transparent rules.",
    ),
  importantTitle: z.string().default("Important"),
  importantBody: z
    .string()
    .default(
      "This store does not promise guaranteed income, salary, fixed returns or passive income. Qualification rules for Levels 2–6 must be confirmed in writing before production. Reward activation remains feature-flagged off.",
    ),
  hiddenMessage: z.string().default("This program is currently hidden by Admin."),
  chartEyebrow: z.string().default("Six-Level Referral Progress"),
  chartTitle: z.string().default("People counts only — no payout figures"),
  principles: z.array(z.string()).default([]),
  levels: z.array(ReferralLevelSchema).default([]),
});

export const HomeStepSchema = z.object({
  id: z.string(),
  icon: z.enum(["shop", "refer", "earn", "grow"]).default("shop"),
  title: z.string(),
  text: z.string(),
});

export const ContentSchema = z.object({
  navReferralLabel: z.string().default("Referral Program"),
  navPartnerLabel: z.string().default("Partner"),
  homeBadgeFallback: z.string().default("Referral Earning Program"),
  homeHowEyebrow: z.string().default("How it works"),
  homeHowTitle: z.string().default("One clear journey"),
  homeSteps: z.array(HomeStepSchema).default([]),
  homeFeaturedEyebrow: z.string().default("Featured"),
  homeFeaturedTitle: z.string().default("Retail catalogue"),
  homeFeaturedCta: z.string().default("View all products"),
  homeRewardsNote: z
    .string()
    .default(
      "Partner rewards & withdrawals stay feature-flagged off until written compensation policy and legal review are confirmed.",
    ),
  homePartnerCta: z.string().default("Partner preview"),
  homeCtaTitle: z.string().default("Ready to shop SNN Digital?"),
  homeCtaBody: z
    .string()
    .default("Browse the live catalogue, add products to cart, and checkout with a clear delivery estimate."),
  homeCtaButton: z.string().default("Start shopping"),
  shopEyebrow: z.string().default("Catalogue"),
  shopTitle: z.string().default("Shop"),
  shopSubtitle: z
    .string()
    .default("Live product catalogue. Prices, stock and availability are managed from Admin."),
  shopSearchPlaceholder: z.string().default("Search products..."),
  shopEmpty: z.string().default("No products match your search."),
  cartTitle: z.string().default("Cart"),
  cartSubtitle: z.string().default("Review items, then continue to secure checkout."),
  cartEmpty: z.string().default("Your cart is empty."),
  cartNote: z.string().default("Shipping is calculated at checkout from the live Admin rules."),
  checkoutTitle: z.string().default("Checkout"),
  checkoutEmpty: z.string().default("Your cart is empty."),
  loginTitle: z.string().default("Secure login"),
  registerTitle: z.string().default("Create account"),
  loginNote: z
    .string()
    .default("Sign in with the email used at checkout to see your live orders."),
  partnerEyebrow: z.string().default("Partner dashboard"),
  partnerPreviewNote: z.string().default("Preview partner · values managed from Admin"),
  partnerDisabled: z.string().default("Partner preview is currently hidden by Admin."),
  footerExploreTitle: z.string().default("Explore"),
  footerNoteTitle: z.string().default("Note"),
  footerNote: z
    .string()
    .default(
      "Public charts show people counts only — no earning amounts. Reward activation stays disabled until legal sign-off.",
    ),
});

export const PartnerReferralSchema = z.object({
  id: z.string(),
  name: z.string(),
  date: z.string(),
  qualified: z.boolean().default(false),
});

export const PartnerPreviewSchema = z.object({
  enabled: z.boolean().default(true),
  partnerId: z.string().default("SNN-P-1042"),
  displayName: z.string().default("Demo partner"),
  referralCode: z.string().default("SNN-P-1042"),
  level1Progress: z.number().int().min(0).default(0),
  referrals: z.array(PartnerReferralSchema).default([]),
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
  content: ContentSchema,
  partnerPreview: PartnerPreviewSchema,
  orders: z.array(OrderSchema).default([]),
});

export type Product = z.infer<typeof ProductSchema>;
export type Order = z.infer<typeof OrderSchema>;
export type StoreConfig = z.infer<typeof StoreConfigSchema>;
export type PaymentConfig = z.infer<typeof PaymentConfigSchema>;
export type ShippingRule = z.infer<typeof ShippingRuleSchema>;
export type HomeStep = z.infer<typeof HomeStepSchema>;
export type PartnerReferral = z.infer<typeof PartnerReferralSchema>;
export type ContentConfig = z.infer<typeof ContentSchema>;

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

export function peopleCount(value: string) {
  return Number(String(value).replace(/,/g, "")) || 0;
}

export function shippingAmount(rule: ShippingRule | undefined, subtotal: number) {
  if (!rule) return 0;
  if (rule.freeAbove != null && rule.freeAbove > 0 && subtotal >= rule.freeAbove) {
    return 0;
  }
  return rule.fee;
}
