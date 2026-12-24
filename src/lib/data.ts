export type Product = {
  id: string;
  slug: string;
  name: string;
  category: string;
  price: number;
  mrp: number;
  short: string;
  description: string;
  specs: string[];
  delivery: string;
  warranty: string;
  badge?: string;
  accent: string;
};

export type ReferralLevel = {
  level: number;
  peopleCount: string;
  label: string;
  status: "locked" | "in_progress" | "pending_verification" | "completed";
  progress: number;
  target: number;
};

export type Order = {
  id: string;
  date: string;
  items: string;
  total: number;
  status: "Processing" | "Shipped" | "Delivered" | "Cancelled";
};

export type WithdrawalRequest = {
  id: string;
  level: number;
  date: string;
  status:
    | "Submitted"
    | "Under Review"
    | "Approved"
    | "Rejected"
    | "Processing"
    | "Paid";
  remark?: string;
};

export type AdminStat = {
  label: string;
  value: string;
  delta: string;
};

export const products: Product[] = [
  {
    id: "sku-2499",
    slug: "snn-starter-kit",
    name: "SNN Digital Starter Kit",
    category: "Featured",
    price: 2499,
    mrp: 3499,
    short: "Premium retail starter pack — genuine product value with full support.",
    description:
      "The SNN Digital Starter Kit is a curated retail product designed for everyday usefulness. Includes product access, onboarding guide, and customer support. Exact SKU, taxes, delivery and refund terms will be confirmed before go-live.",
    specs: [
      "Genuine retail product value",
      "Digital onboarding guide",
      "Customer support access",
      "Invoice & order tracking",
    ],
    delivery: "3–5 business days (metro)",
    warranty: "As per seller policy (demo)",
    badge: "Best Seller",
    accent: "#C9A227",
  },
  {
    id: "sku-growth",
    slug: "growth-essentials-pack",
    name: "Growth Essentials Pack",
    category: "Lifestyle",
    price: 1899,
    mrp: 2499,
    short: "Everyday essentials curated for quality and value.",
    description:
      "A thoughtfully assembled lifestyle pack for customers who want reliable everyday products with transparent pricing and easy returns.",
    specs: ["Curated selection", "Quality checked", "Easy returns", "GST invoice"],
    delivery: "4–6 business days",
    warranty: "7-day replacement (demo)",
    accent: "#10B981",
  },
  {
    id: "sku-pro",
    slug: "professional-care-set",
    name: "Professional Care Set",
    category: "Premium",
    price: 3999,
    mrp: 4999,
    short: "Elevated product set for customers who prefer premium finish.",
    description:
      "Premium care set with refined packaging and detailed product specs. Ideal showcase SKU for the demo catalogue experience.",
    specs: ["Premium packaging", "Detailed specs sheet", "Priority support", "Secure checkout"],
    delivery: "2–4 business days",
    warranty: "30-day support (demo)",
    badge: "Premium",
    accent: "#3B82F6",
  },
  {
    id: "sku-family",
    slug: "family-value-bundle",
    name: "Family Value Bundle",
    category: "Bundles",
    price: 5499,
    mrp: 6999,
    short: "Multi-item bundle with clear savings and delivery tracking.",
    description:
      "A family-oriented bundle demonstrating multi-item cart, taxes preview, and delivery estimate in the demo checkout flow.",
    specs: ["Multi-item value", "Savings vs MRP", "Tracking enabled", "Support desk"],
    delivery: "5–7 business days",
    warranty: "As listed per item (demo)",
    accent: "#A78BFA",
  },
  {
    id: "sku-digital",
    slug: "digital-access-card",
    name: "Digital Access Card",
    category: "Digital",
    price: 999,
    mrp: 1299,
    short: "Instant digital fulfilment demo product.",
    description:
      "Shows how digital products can sit alongside physical retail SKUs in the same catalogue — instant confirmation after checkout.",
    specs: ["Instant delivery", "Account linked", "Resend access", "Secure login"],
    delivery: "Instant (email)",
    warranty: "Account support (demo)",
    accent: "#22D3EE",
  },
  {
    id: "sku-wellness",
    slug: "daily-wellness-box",
    name: "Daily Wellness Box",
    category: "Lifestyle",
    price: 2799,
    mrp: 3299,
    short: "Monthly-style wellness assortment for the lifestyle aisle.",
    description:
      "A wellness-inspired retail box used in the demo to show category browsing, product imagery placeholders, and cart upsells.",
    specs: ["Assorted items", "Fresh batch labelling", "Nutrition card", "Easy reorder"],
    delivery: "3–5 business days",
    warranty: "Freshness guarantee (demo)",
    accent: "#34D399",
  },
  {
    id: "sku-umrah",
    slug: "umrah-package",
    name: "Umrah Package",
    category: "Umrah",
    price: 89999,
    mrp: 99999,
    short: "Guided Umrah package enquiry with support for travel planning.",
    description:
      "A retail Umrah package listing used so customers can enquire, register with a referral code, and let Admin manage package details, price and availability.",
    specs: ["Package enquiry", "Travel support", "Referral tracking", "Admin-managed pricing"],
    delivery: "As confirmed after booking",
    warranty: "As per package terms",
    badge: "Umrah",
    accent: "#C9A227",
  },
];

export const referralLevelsPublic = [
  { level: 1, people: "10", label: "10 direct referrals" },
  { level: 2, people: "100", label: "100 people in Level 2" },
  { level: 3, people: "1,000", label: "1,000 people in Level 3" },
  { level: 4, people: "10,000", label: "10,000 people in Level 4" },
  { level: 5, people: "1,00,000", label: "1,00,000 people in Level 5" },
  { level: 6, people: "10,00,000", label: "10,00,000 people in Level 6" },
];

export const partnerLevelsDemo: ReferralLevel[] = [
  {
    level: 1,
    peopleCount: "10",
    label: "Direct referrals",
    status: "in_progress",
    progress: 7,
    target: 10,
  },
  {
    level: 2,
    peopleCount: "100",
    label: "Level 2 network",
    status: "locked",
    progress: 0,
    target: 100,
  },
  {
    level: 3,
    peopleCount: "1,000",
    label: "Level 3 network",
    status: "locked",
    progress: 0,
    target: 1000,
  },
  {
    level: 4,
    peopleCount: "10,000",
    label: "Level 4 network",
    status: "locked",
    progress: 0,
    target: 10000,
  },
  {
    level: 5,
    peopleCount: "1,00,000",
    label: "Level 5 network",
    status: "locked",
    progress: 0,
    target: 100000,
  },
  {
    level: 6,
    peopleCount: "10,00,000",
    label: "Level 6 network",
    status: "locked",
    progress: 0,
    target: 1000000,
  },
];

export const partnerReferralsDemo = [
  { id: "R-1001", name: "A****a S.", date: "12 Nov 2026", qualified: true },
  { id: "R-1002", name: "R****h K.", date: "14 Nov 2026", qualified: true },
  { id: "R-1003", name: "P****i M.", date: "15 Nov 2026", qualified: true },
  { id: "R-1004", name: "V****l T.", date: "17 Nov 2026", qualified: true },
  { id: "R-1005", name: "S****a N.", date: "18 Nov 2026", qualified: false },
  { id: "R-1006", name: "K****n D.", date: "20 Nov 2026", qualified: true },
  { id: "R-1007", name: "M****a J.", date: "22 Nov 2026", qualified: true },
  { id: "R-1008", name: "N****a P.", date: "24 Nov 2026", qualified: true },
];

export const customerOrders: Order[] = [
  {
    id: "ORD-88421",
    date: "18 Nov 2026",
    items: "SNN Digital Starter Kit × 1",
    total: 2499,
    status: "Delivered",
  },
  {
    id: "ORD-88502",
    date: "24 Nov 2026",
    items: "Growth Essentials Pack × 1",
    total: 1899,
    status: "Shipped",
  },
];

export const withdrawalHistory: WithdrawalRequest[] = [
  {
    id: "WD-DEMO-001",
    level: 1,
    date: "—",
    status: "Submitted",
    remark: "Demo placeholder — available after Level 1 verification",
  },
];

export const adminStats: AdminStat[] = [
  { label: "Orders today", value: "48", delta: "+12%" },
  { label: "Customers", value: "1,284", delta: "+86" },
  { label: "Partners", value: "312", delta: "+19" },
  { label: "Pending withdrawals", value: "7", delta: "Review" },
];

export const adminOrders = [
  { id: "ORD-88510", customer: "Priya M.", total: 2499, status: "Processing" },
  { id: "ORD-88509", customer: "Rahul K.", total: 3999, status: "Shipped" },
  { id: "ORD-88508", customer: "Anita S.", total: 1899, status: "Delivered" },
  { id: "ORD-88507", customer: "Vikram T.", total: 5499, status: "Processing" },
];

export const adminWithdrawals = [
  {
    id: "WD-2201",
    partner: "SNN-P-1042",
    level: 1,
    status: "Under Review",
    date: "25 Nov 2026",
  },
  {
    id: "WD-2198",
    partner: "SNN-P-0988",
    level: 1,
    status: "Approved",
    date: "23 Nov 2026",
  },
  {
    id: "WD-2190",
    partner: "SNN-P-0871",
    level: 2,
    status: "Need More Information",
    date: "21 Nov 2026",
  },
];

export { formatINR } from "@/lib/store/schema";

export function getProduct(slug: string) {
  return products.find((p) => p.slug === slug);
}
