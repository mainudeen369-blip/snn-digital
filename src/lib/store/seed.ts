import { products as demoProducts } from "@/lib/data";
import { STORE_SCHEMA_VERSION, type StoreConfig } from "./schema";

export const defaultStore: StoreConfig = {
  schemaVersion: STORE_SCHEMA_VERSION,
  updatedAt: new Date().toISOString(),
  brand: {
    name: "SNN DIGITAL",
    tagline: "Shop. Refer. Earn. Grow.",
    logoUrl: "/snn-logo.jpeg",
    supportEmail: "support@snndigital.demo",
    supportPhone: "+91 90000 00000",
    heroHeadline: "SNN DIGITAL",
    heroSubline:
      "Shop. Refer. Earn. Grow. — premium retail with a trusted referral journey.",
    footerBlurb:
      "Premium retail e-commerce with an integrated Referral Earning Program. Products, prices and checkout settings are managed from Admin.",
  },
  payment: {
    provider: "mock",
    displayName: "Secure Checkout",
    testMode: true,
  },
  shipping: [
    {
      id: "std",
      label: "Standard delivery",
      fee: 79,
      eta: "3–5 business days",
      freeAbove: 2499,
    },
  ],
  products: demoProducts.map((product) => ({
    ...product,
    stock: 100,
    active: true,
  })),
  referral: {
    enabled: true,
    programName: "Referral Earning Program",
    level1Cap: 10,
    rewardsEnabled: false,
    withdrawalsEnabled: false,
    disclaimer:
      "People counts only. No earning amounts. Rewards require written policy and legal review.",
    levels: [
      { level: 1, people: "10", label: "10 direct referrals" },
      { level: 2, people: "100", label: "100 people in Level 2" },
      { level: 3, people: "1,000", label: "1,000 people in Level 3" },
      { level: 4, people: "10,000", label: "10,000 people in Level 4" },
      { level: 5, people: "1,00,000", label: "1,00,000 people in Level 5" },
      { level: 6, people: "10,00,000", label: "10,00,000 people in Level 6" },
    ],
  },
  orders: [],
};
