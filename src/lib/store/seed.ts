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
  products: demoProducts.map((product, index) => ({
    ...product,
    stock: 100,
    active: true,
    featured: index < 3,
  })),
  referral: {
    enabled: true,
    programName: "Referral Earning Program",
    level1Cap: 10,
    sequentialUnlock: true,
    rewardsEnabled: false,
    withdrawalsEnabled: false,
    disclaimer:
      "People counts only. No earning amounts. Rewards require written policy and legal review.",
    headline: "Grow with clarity and trust",
    intro:
      "Shopping stays a genuine retail experience. Partners who opt in get referral tracking, six-level progress, and eligible withdrawal requests — with transparent rules.",
    importantTitle: "Important",
    importantBody:
      "This store does not promise guaranteed income, salary, fixed returns or passive income. Qualification rules for Levels 2–6 must be confirmed in writing before production. Reward activation remains feature-flagged off.",
    hiddenMessage: "This program is currently hidden by Admin.",
    chartEyebrow: "Six-Level Referral Progress",
    chartTitle: "People counts only — no payout figures",
    principles: [
      "Public chart shows people counts only — never earning amounts.",
      "Withdrawal requests appear only after a level is verified complete.",
      "Rewards stay disabled until legal and compensation policy sign-off.",
    ],
    levels: [
      { level: 1, people: "10", label: "10 direct referrals" },
      { level: 2, people: "100", label: "100 people in Level 2" },
      { level: 3, people: "1,000", label: "1,000 people in Level 3" },
      { level: 4, people: "10,000", label: "10,000 people in Level 4" },
      { level: 5, people: "1,00,000", label: "1,00,000 people in Level 5" },
      { level: 6, people: "10,00,000", label: "10,00,000 people in Level 6" },
    ],
  },
  content: {
    navReferralLabel: "Referral Program",
    navPartnerLabel: "Partner",
    homeBadgeFallback: "Referral Earning Program",
    homeHowEyebrow: "How it works",
    homeHowTitle: "One clear journey",
    homeSteps: [
      {
        id: "step-shop",
        icon: "shop",
        title: "Shop",
        text: "Browse genuine retail products with clear pricing, delivery and support.",
      },
      {
        id: "step-refer",
        icon: "refer",
        title: "Refer",
        text: "Opt in as a partner, share your unique link, and track Level 1 progress.",
      },
      {
        id: "step-earn",
        icon: "earn",
        title: "Earn",
        text: "Complete verified levels sequentially — rewards stay policy-gated.",
      },
      {
        id: "step-grow",
        icon: "grow",
        title: "Grow",
        text: "Unlock the next level only after the previous one is verified complete.",
      },
    ],
    homeFeaturedEyebrow: "Featured",
    homeFeaturedTitle: "Retail catalogue",
    homeFeaturedCta: "View all products",
    homeRewardsNote:
      "Partner rewards & withdrawals stay feature-flagged off until written compensation policy and legal review are confirmed.",
    homePartnerCta: "Partner preview",
    homeCtaTitle: "Ready to shop SNN Digital?",
    homeCtaBody:
      "Browse the live catalogue, add products to cart, and checkout with a clear delivery estimate.",
    homeCtaButton: "Start shopping",
    shopEyebrow: "Catalogue",
    shopTitle: "Shop",
    shopSubtitle:
      "Live product catalogue. Prices, stock and availability are managed from Admin.",
    shopSearchPlaceholder: "Search products...",
    shopEmpty: "No products match your search.",
    cartTitle: "Cart",
    cartSubtitle: "Review items, then continue to secure checkout.",
    cartEmpty: "Your cart is empty.",
    cartNote: "Shipping is calculated at checkout from the live Admin rules.",
    checkoutTitle: "Checkout",
    checkoutEmpty: "Your cart is empty.",
    loginTitle: "Secure login",
    registerTitle: "Create account",
    loginNote: "Sign in with the email used at checkout to see your live orders.",
    partnerEyebrow: "Partner dashboard",
    partnerPreviewNote: "Preview partner · values managed from Admin",
    partnerDisabled: "Partner preview is currently hidden by Admin.",
    footerExploreTitle: "Explore",
    footerNoteTitle: "Note",
    footerNote:
      "Public charts show people counts only — no earning amounts. Reward activation stays disabled until legal sign-off.",
  },
  partnerPreview: {
    enabled: true,
    partnerId: "SNN-P-1042",
    displayName: "Demo partner",
    referralCode: "SNN-P-1042",
    level1Progress: 7,
    referrals: [
      { id: "R-1001", name: "A****a S.", date: "12 Nov 2026", qualified: true },
      { id: "R-1002", name: "R****h K.", date: "14 Nov 2026", qualified: true },
      { id: "R-1003", name: "P****i M.", date: "15 Nov 2026", qualified: true },
      { id: "R-1004", name: "V****l T.", date: "17 Nov 2026", qualified: true },
      { id: "R-1005", name: "S****a N.", date: "18 Nov 2026", qualified: false },
      { id: "R-1006", name: "K****n D.", date: "20 Nov 2026", qualified: true },
      { id: "R-1007", name: "M****a J.", date: "22 Nov 2026", qualified: true },
    ],
  },
  orders: [],
};
