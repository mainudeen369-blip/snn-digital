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
  images: z.array(z.string()).max(5).default([]),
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

export const AuthConfigSchema = z.object({
  otpSignupEnabled: z.boolean().default(false),
  otpLoginEnabled: z.boolean().default(false),
  otpProvider: z.enum(["none", "msg91", "twilio"]).default("none"),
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
  rewardAmount: z.number().min(0).default(0),
  leadCost: z.number().min(0).default(50),
  leadRequestsEnabled: z.boolean().default(true),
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
  homeVideoUrl: z.string().default(""),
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
    .default(
      "Register free with your name, age, gender, location and mobile number. Mobile OTP verification and OTP sign-in will be added after the SMS package is connected.",
    ),
  partnerEyebrow: z.string().default("Partner dashboard"),
  partnerPreviewNote: z.string().default("Live referral tracking for your account"),
  partnerDisabled: z.string().default("Partner dashboard is currently hidden by Admin."),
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

export const MemberGenderSchema = z.enum(["male", "female", "other", ""]);

export const MemberSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  phone: z.string().default(""),
  age: z.number().int().min(0).max(120).default(0),
  gender: MemberGenderSchema.default(""),
  location: z.string().default(""),
  phoneVerified: z.boolean().default(false),
  udid: z.string().default(""),
  passwordHash: z.string().default(""),
  passwordSalt: z.string().default(""),
  referralCode: z.string(),
  referredByCode: z.string().optional(),
  referredByMemberId: z.string().optional(),
  partnerOptIn: z.boolean().default(true),
  active: z.boolean().default(true),
  createdAt: z.string(),
});

export const ReferralAttributionSchema = z.object({
  id: z.string(),
  referrerId: z.string(),
  referredMemberId: z.string(),
  codeUsed: z.string(),
  source: z.enum(["code", "link", "lead"]).default("code"),
  qualified: z.boolean().default(true),
  createdAt: z.string(),
});

export const PayoutRequestSchema = z.object({
  id: z.string(),
  memberId: z.string(),
  amount: z.number().min(0),
  referralCount: z.number().int().min(0),
  fullName: z.string(),
  phone: z.string(),
  bankName: z.string(),
  accountNumber: z.string(),
  ifsc: z.string(),
  status: z.enum(["submitted", "approved", "rejected", "paid"]),
  adminRemark: z.string().optional(),
  paymentRef: z.string().optional(),
  createdAt: z.string(),
  reviewedAt: z.string().optional(),
});

export const LeadRecordSchema = z.object({
  id: z.string(),
  name: z.string(),
  phone: z.string(),
  email: z.string().optional(),
  packageInterest: z.string().default("Umrah package"),
  notes: z.string().optional(),
  status: z.enum(["available", "assigned", "converted"]).default("available"),
  assignedToMemberId: z.string().optional(),
  createdAt: z.string(),
});

export const LeadRequestSchema = z.object({
  id: z.string(),
  memberId: z.string(),
  quantity: z.number().int().min(1),
  unitCost: z.number().min(0),
  totalCost: z.number().min(0),
  // submitted -> approved (leads reserved) -> paid (contacts visible). "fulfilled" is the older flow.
  status: z.enum(["submitted", "approved", "paid", "fulfilled", "rejected"]),
  assignedLeadIds: z.array(z.string()).default([]),
  adminRemark: z.string().optional(),
  paymentProvider: z.string().optional(),
  paymentRef: z.string().optional(),
  gatewayOrderId: z.string().optional(),
  paidAt: z.string().optional(),
  createdAt: z.string(),
  reviewedAt: z.string().optional(),
});

export const NotificationSchema = z.object({
  id: z.string(),
  audience: z.enum(["admin", "member"]),
  memberId: z.string().optional(),
  title: z.string(),
  body: z.string().default(""),
  /** Admin tab id, or a website path for members. */
  link: z.string().optional(),
  read: z.boolean().default(false),
  createdAt: z.string(),
});

export const StoreConfigSchema = z.object({
  schemaVersion: z.literal(STORE_SCHEMA_VERSION),
  updatedAt: z.string(),
  brand: BrandSchema,
  payment: PaymentConfigSchema,
  auth: AuthConfigSchema.default({
    otpSignupEnabled: false,
    otpLoginEnabled: false,
    otpProvider: "none",
  }),
  shipping: z.array(ShippingRuleSchema),
  products: z.array(ProductSchema),
  referral: ReferralConfigSchema,
  content: ContentSchema,
  partnerPreview: PartnerPreviewSchema,
  orders: z.array(OrderSchema).default([]),
  members: z.array(MemberSchema).default([]),
  attributions: z.array(ReferralAttributionSchema).default([]),
  payoutRequests: z.array(PayoutRequestSchema).default([]),
  leadPool: z.array(LeadRecordSchema).default([]),
  leadRequests: z.array(LeadRequestSchema).default([]),
  notifications: z.array(NotificationSchema).default([]),
});

export type Product = z.infer<typeof ProductSchema>;
export type Order = z.infer<typeof OrderSchema>;
export type StoreConfig = z.infer<typeof StoreConfigSchema>;
export type PaymentConfig = z.infer<typeof PaymentConfigSchema>;
export type AuthConfig = z.infer<typeof AuthConfigSchema>;
export type MemberGender = z.infer<typeof MemberGenderSchema>;
export type ShippingRule = z.infer<typeof ShippingRuleSchema>;
export type HomeStep = z.infer<typeof HomeStepSchema>;
export type PartnerReferral = z.infer<typeof PartnerReferralSchema>;
export type ContentConfig = z.infer<typeof ContentSchema>;
export type Member = z.infer<typeof MemberSchema>;
export type ReferralAttribution = z.infer<typeof ReferralAttributionSchema>;
export type PayoutRequest = z.infer<typeof PayoutRequestSchema>;
export type LeadRecord = z.infer<typeof LeadRecordSchema>;
export type LeadRequest = z.infer<typeof LeadRequestSchema>;
export type AppNotification = z.infer<typeof NotificationSchema>;
export type PublicMember = Omit<Member, "passwordHash" | "passwordSalt">;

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
