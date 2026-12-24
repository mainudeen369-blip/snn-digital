"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Boxes,
  CreditCard,
  ExternalLink,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Pencil,
  Bell,
  BookOpen,
  Plus,
  RefreshCw,
  Search,
  Settings2,
  ShoppingBag,
  Trash2,
  Truck,
  UserRound,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { HomeVideo } from "@/components/HomeVideo";
import { ProductImagesField } from "@/components/ProductImagesField";
import { ProductPhoto } from "@/components/ProductPhoto";
import { readableVideoUrl } from "@/lib/home-video";
import {
  contactCountLabel,
  contactIsVisibleToMember,
  contactsAreVisible,
  leadPoolStatusView,
  leadRequestStatusView,
  requestNeedsContacts,
} from "@/lib/lead-status";
import { normalizeStore } from "@/lib/store/normalize";
import { defaultStore } from "@/lib/store/seed";
import {
  formatINR,
  slugify,
  type HomeStep,
  type LeadRecord,
  type MemberGender,
  type LeadRequest,
  type Order,
  type PartnerReferral,
  type PayoutRequest,
  type Product,
  type PublicMember,
  type StoreConfig,
} from "@/lib/store/schema";

const tabs = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "products", label: "Products", icon: Boxes },
  { id: "orders", label: "Orders", icon: ShoppingBag },
  { id: "brand", label: "Brand", icon: Settings2 },
  { id: "website", label: "Website", icon: FileText },
  { id: "payments", label: "Payments", icon: CreditCard },
  { id: "shipping", label: "Shipping", icon: Truck },
  { id: "referral", label: "Referral settings", icon: Users },
  { id: "members", label: "Members & referrals", icon: UserRound },
  { id: "payouts", label: "Rewards & payouts", icon: Wallet },
  { id: "leads", label: "Leads", icon: Boxes },
  { id: "partner", label: "Partner", icon: UserRound },
] as const;

type TabId = (typeof tabs)[number]["id"];
type ReferralPanel = "settings" | "levels" | "principles";
type MemberPanel = "members" | "attributions";

const referralPanels: { id: ReferralPanel; label: string }[] = [
  { id: "settings", label: "Program settings" },
  { id: "levels", label: "Six-level chart" },
  { id: "principles", label: "Public principles" },
];
type ShippingRule = StoreConfig["shipping"][number];
type ReferralLevel = StoreConfig["referral"]["levels"][number];

const PAGE_SIZE = 5;
const orderStatuses: Order["status"][] = [
  "pending_payment",
  "paid",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
];

const brandFields = [
  ["name", "Brand name"],
  ["tagline", "Tagline"],
  ["logoUrl", "Logo URL"],
  ["heroHeadline", "Hero headline"],
  ["heroSubline", "Hero subline"],
  ["supportEmail", "Support email"],
  ["supportPhone", "Support phone"],
  ["footerBlurb", "Footer text"],
] as const;

const contentFields = [
  ["navReferralLabel", "Nav referral label"],
  ["navPartnerLabel", "Nav partner label"],
  ["homeBadgeFallback", "Home badge fallback"],
  ["homeHowEyebrow", "Home how-it-works eyebrow"],
  ["homeHowTitle", "Home how-it-works title"],
  ["homeFeaturedEyebrow", "Home featured eyebrow"],
  ["homeFeaturedTitle", "Home featured title"],
  ["homeFeaturedCta", "Home featured button"],
  ["homeRewardsNote", "Home rewards note"],
  ["homePartnerCta", "Home partner button"],
  ["homeCtaTitle", "Home CTA title"],
  ["homeCtaBody", "Home CTA text"],
  ["homeCtaButton", "Home CTA button"],
  ["shopEyebrow", "Shop eyebrow"],
  ["shopTitle", "Shop title"],
  ["shopSubtitle", "Shop subtitle"],
  ["shopSearchPlaceholder", "Shop search placeholder"],
  ["shopEmpty", "Shop empty text"],
  ["cartTitle", "Cart title"],
  ["cartSubtitle", "Cart subtitle"],
  ["cartEmpty", "Cart empty text"],
  ["cartNote", "Cart note"],
  ["checkoutTitle", "Checkout title"],
  ["checkoutEmpty", "Checkout empty text"],
  ["loginTitle", "Login title"],
  ["registerTitle", "Register title"],
  ["loginNote", "Login note"],
  ["partnerEyebrow", "Partner eyebrow"],
  ["partnerPreviewNote", "Partner preview note"],
  ["partnerDisabled", "Partner hidden text"],
  ["footerExploreTitle", "Footer explore title"],
  ["footerNoteTitle", "Footer note title"],
  ["footerNote", "Footer note"],
] as const;

const partnerFields = [
  ["enabled", "Show partner preview"],
  ["partnerId", "Partner ID"],
  ["displayName", "Display name"],
  ["referralCode", "Referral code"],
  ["level1Progress", "Level 1 progress"],
] as const;

const emptyProduct = (): Product => ({
  id: `sku-${Date.now().toString(36)}`,
  slug: `new-product-${Date.now().toString(36)}`,
  name: "New product",
  category: "Featured",
  price: 999,
  mrp: 1299,
  short: "Short description",
  description: "Full product description",
  specs: [],
  delivery: "3–5 business days",
  warranty: "As per seller policy",
  accent: "#C9A227",
  images: [],
  stock: 50,
  active: true,
  featured: false,
});

/** Everyone who reached the referral target, with their latest reward record. */
function rewardRows(config: StoreConfig) {
  return config.members
    .map((member) => {
      const count = config.attributions.filter(
        (entry) => entry.referrerId === member.id && entry.qualified,
      ).length;
      const own = config.payoutRequests.filter((entry) => entry.memberId === member.id);
      const payout = own.find((entry) => entry.status !== "rejected") || own[0];
      return { member, count, payout };
    })
    .filter((row) => row.count >= config.referral.level1Cap);
}

function paginate<T>(items: T[], page: number) {
  const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const current = Math.min(page, totalPages);
  const start = (current - 1) * PAGE_SIZE;
  return {
    page: current,
    totalPages,
    total: items.length,
    rows: items.slice(start, start + PAGE_SIZE),
  };
}

function PaginationBar({
  page,
  totalPages,
  total,
  onPage,
}: {
  page: number;
  totalPages: number;
  total: number;
  onPage: (page: number) => void;
}) {
  return (
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-white/8 px-4 py-3 text-xs text-muted">
      <span>
        {total} record{total === 1 ? "" : "s"} · Page {page} of {totalPages}
      </span>
      <div className="flex gap-2">
        <button
          type="button"
          className="rounded-full border border-white/10 px-3 py-1 disabled:opacity-40"
          disabled={page <= 1}
          onClick={() => onPage(page - 1)}
        >
          Previous
        </button>
        <button
          type="button"
          className="rounded-full border border-white/10 px-3 py-1 disabled:opacity-40"
          disabled={page >= totalPages}
          onClick={() => onPage(page + 1)}
        >
          Next
        </button>
      </div>
    </div>
  );
}

function HoverTip({
  text,
  children,
}: {
  text: string;
  children: React.ReactNode;
}) {
  return (
    <span className="group relative inline-flex max-w-full cursor-help">
      {children}
      <span
        role="tooltip"
        className="pointer-events-none absolute left-0 top-[calc(100%+6px)] z-50 hidden w-72 rounded-xl border border-gold-500/30 bg-navy-950 px-3 py-2 text-left text-xs leading-5 text-silver shadow-[0_12px_40px_rgba(0,0,0,0.45)] group-hover:block group-focus-within:block"
      >
        {text}
      </span>
    </span>
  );
}

function ActionButtons({
  onEdit,
  onDelete,
}: {
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="flex gap-2">
      <button
        type="button"
        onClick={onEdit}
        className="inline-flex items-center gap-1 rounded-full border border-white/10 px-2.5 py-1 text-xs text-silver hover:border-gold-500/40"
      >
        <Pencil size={12} />
        Edit
      </button>
      <button
        type="button"
        onClick={onDelete}
        className="inline-flex items-center gap-1 rounded-full border border-red-400/20 px-2.5 py-1 text-xs text-red-300"
      >
        <Trash2 size={12} />
        Delete
      </button>
    </div>
  );
}

export default function AdminPage() {
  const { refresh } = useStore();
  const [checking, setChecking] = useState(true);
  const [authed, setAuthed] = useState(false);
  const [usingDefaults, setUsingDefaults] = useState(false);
  const [driver, setDriver] = useState("file");
  const [paymentsReady, setPaymentsReady] = useState({
    razorpay: false,
    stripe: false,
    mock: true,
  });
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [tab, setTab] = useState<TabId>("overview");
  const [referralPanel, setReferralPanel] = useState<ReferralPanel>("settings");
  const [memberPanel, setMemberPanel] = useState<MemberPanel>("members");
  const [draft, setDraft] = useState<StoreConfig | null>(null);
  const [savedSnapshot, setSavedSnapshot] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [productQuery, setProductQuery] = useState("");
  const [orderQuery, setOrderQuery] = useState("");
  const [pages, setPages] = useState({
    overviewOrders: 1,
    overviewProducts: 1,
    products: 1,
    orders: 1,
    brand: 1,
    website: 1,
    websiteSteps: 1,
    payments: 1,
    shipping: 1,
    referralSettings: 1,
    referralLevels: 1,
    referralPrinciples: 1,
    partner: 1,
    partnerReferrals: 1,
    members: 1,
    attributions: 1,
    payouts: 1,
    eligible: 1,
    leadPool: 1,
    leadRequests: 1,
  });
  const [memberQuery, setMemberQuery] = useState("");
  const [memberEditor, setMemberEditor] = useState<PublicMember | null>(null);
  const [authEditor, setAuthEditor] = useState<
    "otpSignupEnabled" | "otpLoginEnabled" | "otpProvider" | null
  >(null);
  const [leadEditor, setLeadEditor] = useState<LeadRecord | null>(null);
  const [payoutEditor, setPayoutEditor] = useState<PayoutRequest | null>(null);
  const [productEditor, setProductEditor] = useState<Product | null>(null);
  const [imageUploading, setImageUploading] = useState(false);
  const [videoUploading, setVideoUploading] = useState(false);
  const [videoLink, setVideoLink] = useState("");
  const [videoError, setVideoError] = useState("");
  const [rewardPanel, setRewardPanel] = useState<"eligible" | "requests">("eligible");
  const [notesOpen, setNotesOpen] = useState(false);
  const [leadFocus, setLeadFocus] = useState<{ memberId: string; requestId?: string } | null>(
    null,
  );
  const editingRef = useRef(false);
  const reloadRef = useRef<() => void>(() => undefined);
  const [orderEditor, setOrderEditor] = useState<Order | null>(null);
  const [shippingEditor, setShippingEditor] = useState<ShippingRule | null>(null);
  const [levelEditor, setLevelEditor] = useState<ReferralLevel | null>(null);
  const [brandEditor, setBrandEditor] = useState<(typeof brandFields)[number][0] | null>(null);
  const [contentEditor, setContentEditor] = useState<(typeof contentFields)[number][0] | null>(null);
  const [stepEditor, setStepEditor] = useState<HomeStep | null>(null);
  const [principleEditor, setPrincipleEditor] = useState<{ index: number; value: string } | null>(
    null,
  );
  const [partnerEditor, setPartnerEditor] = useState<(typeof partnerFields)[number][0] | null>(null);
  const [referralEditorRow, setReferralEditorRow] = useState<PartnerReferral | null>(null);
  const [paymentEditor, setPaymentEditor] = useState<"provider" | "displayName" | "testMode" | null>(
    null,
  );
  const [referralEditor, setReferralEditor] = useState<
    | "enabled"
    | "programName"
    | "level1Cap"
    | "sequentialUnlock"
    | "rewardsEnabled"
    | "withdrawalsEnabled"
    | "rewardAmount"
    | "leadCost"
    | "leadRequestsEnabled"
    | "disclaimer"
    | "headline"
    | "intro"
    | "importantTitle"
    | "importantBody"
    | "hiddenMessage"
    | "chartEyebrow"
    | "chartTitle"
    | null
  >(null);
  const [confirmDelete, setConfirmDelete] = useState<{
    title: string;
    detail: string;
    confirmLabel?: string;
    onConfirm: () => void;
  } | null>(null);

  async function loadSession() {
    const response = await fetch("/api/admin/session", { cache: "no-store" });
    const data = await response.json();
    setAuthed(Boolean(data.authenticated));
    setUsingDefaults(Boolean(data.usingDefaults));
    setDriver(data.driver || "file");
    setPaymentsReady(data.payments || paymentsReady);
    setChecking(false);
    if (data.authenticated) {
      const storeResponse = await fetch("/api/store", { cache: "no-store" });
      const store = await storeResponse.json();
      if (!storeResponse.ok) {
        setError(store.error || "Could not load store data from the database");
        setDraft(null);
        return;
      }
      const { meta: _meta, ...config } = store as StoreConfig & { meta?: unknown };
      try {
        const next = normalizeStore(config);
        setDraft(next);
        setSavedSnapshot(JSON.stringify(next));
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : "Could not read store data");
        setDraft(null);
      }
    }
  }

  useEffect(() => {
    loadSession().catch(() => setChecking(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setVideoLink(draft?.content.homeVideoUrl || "");
  }, [draft?.content.homeVideoUrl]);

  useEffect(() => {
    const applyTabFromUrl = () => {
      const requested = new URLSearchParams(window.location.search).get("tab");
      const next =
        requested && tabs.some((item) => item.id === requested)
          ? (requested as TabId)
          : "overview";
      setTab(next);
      setMenuOpen(false);
    };
    applyTabFromUrl();
    window.addEventListener("popstate", applyTabFromUrl);
    return () => window.removeEventListener("popstate", applyTabFromUrl);
  }, []);

  const dirty = Boolean(draft && JSON.stringify(draft) !== savedSnapshot);

  useEffect(() => {
    editingRef.current =
      dirty || saving || Boolean(confirmDelete || orderEditor || productEditor || leadFocus);
    reloadRef.current = () => {
      reloadAdminStore().catch(() => undefined);
    };
  });

  // New signups, referrals and orders show up without reloading the page.
  useEffect(() => {
    if (!authed) return;
    const timer = setInterval(() => reloadRef.current(), 30000);
    return () => clearInterval(timer);
  }, [authed]);

  const eligible = useMemo(() => (draft ? rewardRows(draft) : []), [draft]);

  const pending = useMemo(() => {
    const payouts = draft?.payoutRequests ?? [];
    return {
      approve:
        eligible.filter((row) => !row.payout).length +
        payouts.filter((item) => item.status === "submitted").length,
      pay: payouts.filter((item) => item.status === "approved").length,
      leads: (draft?.leadRequests ?? []).filter(
        (item) => item.status === "submitted" || requestNeedsContacts(item),
      ).length,
    };
  }, [draft, eligible]);

  const adminNotes = (draft?.notifications ?? []).filter((note) => note.audience === "admin");
  const unreadNotes = adminNotes.filter((note) => !note.read).length;

  const badges: Partial<Record<TabId, number>> = {
    payouts: pending.approve + pending.pay,
    leads: pending.leads,
  };

  const stats: {
    label: string;
    value: string;
    target: TabId;
    panel?: MemberPanel;
    alert?: boolean;
  }[] = draft
    ? [
        { label: "Products", value: String(draft.products.length), target: "products" },
        { label: "Orders", value: String(draft.orders.length), target: "orders" },
        {
          label: "Sales",
          value: formatINR(
            draft.orders
              .filter((order) => order.status !== "cancelled" && order.status !== "refunded")
              .reduce((sum, order) => sum + order.total, 0),
          ),
          target: "orders",
        },
        { label: "Members", value: String(draft.members.length), target: "members", panel: "members" },
        {
          label: "Referrals",
          value: String(draft.attributions.length),
          target: "members",
          panel: "attributions",
        },
        {
          label: "Rewards to approve",
          value: String(pending.approve),
          target: "payouts",
          alert: pending.approve > 0,
        },
        { label: "Rewards to pay", value: String(pending.pay), target: "payouts", alert: pending.pay > 0 },
        { label: "Lead requests", value: String(pending.leads), target: "leads", alert: pending.leads > 0 },
      ]
    : [];

  const filteredProducts = useMemo(() => {
    if (!draft) return [];
    const query = productQuery.trim().toLowerCase();
    if (!query) return draft.products;
    return draft.products.filter((product) =>
      [product.name, product.category, product.slug].some((value) =>
        value.toLowerCase().includes(query),
      ),
    );
  }, [draft, productQuery]);

  const filteredMembers = useMemo(() => {
    if (!draft) return [];
    const query = memberQuery.trim().toLowerCase();
    if (!query) return draft.members;
    return draft.members.filter((member) =>
      [
        member.name,
        member.email,
        member.referralCode,
        member.phone,
        member.location,
        member.gender,
        member.udid,
      ].some((value) => String(value || "").toLowerCase().includes(query)),
    );
  }, [draft, memberQuery]);

  const filteredOrders = useMemo(() => {
    if (!draft) return [];
    const query = orderQuery.trim().toLowerCase();
    if (!query) return draft.orders;
    return draft.orders.filter((order) =>
      [order.id, order.customerName, order.customerEmail, order.status].some((value) =>
        value.toLowerCase().includes(query),
      ),
    );
  }, [draft, orderQuery]);

  const paymentRows = draft
    ? [
        { id: "provider" as const, label: "Payment gateway", value: draft.payment.provider },
        { id: "displayName" as const, label: "Checkout label", value: draft.payment.displayName },
        {
          id: "testMode" as const,
          label: "Test mode",
          value: draft.payment.testMode ? "On" : "Off",
        },
      ]
    : [];

  const authRows = draft
    ? [
        {
          id: "otpSignupEnabled" as const,
          label: "Mobile OTP on signup",
          value: draft.auth.otpSignupEnabled ? "On" : "Off",
        },
        {
          id: "otpLoginEnabled" as const,
          label: "Mobile OTP on login",
          value: draft.auth.otpLoginEnabled ? "On" : "Off",
        },
        {
          id: "otpProvider" as const,
          label: "SMS provider",
          value: draft.auth.otpProvider,
        },
      ]
    : [];

  const referralRows = draft
    ? [
        { id: "enabled" as const, label: "Show program", value: draft.referral.enabled ? "Yes" : "No" },
        { id: "programName" as const, label: "Program name", value: draft.referral.programName },
        { id: "level1Cap" as const, label: "Unlock after referrals", value: String(draft.referral.level1Cap) },
        {
          id: "sequentialUnlock" as const,
          label: "Sequential unlock",
          value: draft.referral.sequentialUnlock ? "On" : "Off",
        },
        {
          id: "rewardsEnabled" as const,
          label: "Rewards",
          value: draft.referral.rewardsEnabled ? "On" : "Off",
        },
        {
          id: "withdrawalsEnabled" as const,
          label: "Withdrawals",
          value: draft.referral.withdrawalsEnabled ? "On" : "Off",
        },
        {
          id: "rewardAmount" as const,
          label: "Reward amount",
          value: formatINR(draft.referral.rewardAmount),
        },
        {
          id: "leadCost" as const,
          label: "Cost per shared referral",
          value: formatINR(draft.referral.leadCost),
        },
        {
          id: "leadRequestsEnabled" as const,
          label: "Lead requests",
          value: draft.referral.leadRequestsEnabled ? "On" : "Off",
        },
        { id: "disclaimer" as const, label: "Disclaimer", value: draft.referral.disclaimer },
        { id: "headline" as const, label: "Page headline", value: draft.referral.headline },
        { id: "intro" as const, label: "Page intro", value: draft.referral.intro },
        { id: "importantTitle" as const, label: "Important title", value: draft.referral.importantTitle },
        { id: "importantBody" as const, label: "Important text", value: draft.referral.importantBody },
        { id: "hiddenMessage" as const, label: "Hidden message", value: draft.referral.hiddenMessage },
        { id: "chartEyebrow" as const, label: "Chart eyebrow", value: draft.referral.chartEyebrow },
        { id: "chartTitle" as const, label: "Chart title", value: draft.referral.chartTitle },
      ]
    : [];

  function setPage(key: keyof typeof pages, page: number) {
    setPages((current) => ({ ...current, [key]: page }));
  }

  async function login(event: React.FormEvent) {
    event.preventDefault();
    setLoginError("");
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (!response.ok) {
        setLoginError("Invalid admin email or password");
        return;
      }
      await loadSession();
    } catch {
      setLoginError("Login failed. Please try again.");
    }
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    setAuthed(false);
    setDraft(null);
    setMenuOpen(false);
  }

  async function save(nextDraft = draft) {
    if (!nextDraft) return;
    setSaving(true);
    setError("");
    setMessage("");
    const response = await fetch("/api/store", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...nextDraft, base: saveBase() }),
    });
    const data = await response.json();
    setSaving(false);
    if (!response.ok) {
      setError(data.error || "Save failed");
      return false;
    }
    const next = normalizeStore(data);
    setDraft(next);
    setSavedSnapshot(JSON.stringify(next));
    await refresh();
    setMessage("Saved. Storefront updated.");
    return true;
  }

  // Tells the server what was loaded, so Save applies only your own changes.
  function saveBase() {
    if (!savedSnapshot) return undefined;
    const loaded = JSON.parse(savedSnapshot) as StoreConfig;
    return {
      orders: loaded.orders,
      stock: Object.fromEntries(loaded.products.map((product) => [product.id, product.stock])),
    };
  }

  async function reloadAdminStore() {
    const storeResponse = await fetch("/api/store", { cache: "no-store" });
    const store = await storeResponse.json();
    if (!storeResponse.ok) {
      setError(store.error || "Could not reload store data");
      return;
    }
    const { meta: _meta, ...config } = store as StoreConfig & { meta?: unknown };
    const next = normalizeStore(config);
    if (!editingRef.current) {
      setDraft(next);
      setSavedSnapshot(JSON.stringify(next));
      return;
    }
    // Keep unsaved edits. These lists are never changed by Save, so update them anyway.
    const live = {
      members: next.members,
      attributions: next.attributions,
      payoutRequests: next.payoutRequests,
      leadPool: next.leadPool,
      leadRequests: next.leadRequests,
      notifications: next.notifications,
    };
    setDraft((current) => current && { ...current, ...live });
    setSavedSnapshot((current) => JSON.stringify({ ...JSON.parse(current), ...live }));
  }

  async function adminAction(url: string, method: "POST" | "PATCH", body: object) {
    setError("");
    const response = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) setError(data.error || "Action failed");
    await reloadAdminStore();
    return response.ok;
  }

  function memberLabel(id: string) {
    const member = draft?.members.find((entry) => entry.id === id);
    return member ? `${member.name} · ${member.referralCode}` : id;
  }

  /** Notification links look like "payouts" or "members:attributions". */
  function openLink(link?: string) {
    const [target, panel] = (link || "overview").split(":");
    if (!tabs.some((item) => item.id === target)) return;
    if (target === "members" && (panel === "members" || panel === "attributions")) {
      setMemberPanel(panel);
    }
    openTab(target as TabId);
  }

  function openTab(next: TabId) {
    setTab(next);
    setMenuOpen(false);
    setNotesOpen(false);
    setMessage("");
    setError("");
    const url = next === "overview" ? "/admin" : `/admin?tab=${next}`;
    const current = `${window.location.pathname}${window.location.search}`;
    if (current !== url) window.history.pushState({ adminTab: next }, "", url);
    reloadRef.current();
  }

  if (checking) {
    return (
      <div className="flex min-h-[calc(100dvh-4.75rem)] items-center justify-center text-sm text-muted">
        Checking admin session...
      </div>
    );
  }

  if (!authed) {
    return (
      <div className="flex min-h-[calc(100dvh-4.75rem)] items-center justify-center px-4 py-8">
        <form
          onSubmit={login}
          className="w-full max-w-md rounded-[1.75rem] border border-gold-500/30 bg-navy-900/80 p-6 shadow-[0_24px_80px_rgba(0,0,0,0.45)] sm:p-8"
        >
          <div className="flex items-center gap-3">
            <span className="relative h-12 w-12 overflow-hidden rounded-full border border-gold-500/40">
              <Image src="/snn-logo.jpeg" alt="SNN Digital" fill className="object-cover" sizes="48px" />
            </span>
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-gold-400">Private console</p>
              <h1 className="font-display text-3xl text-white">Admin login</h1>
            </div>
          </div>
          <p className="mt-4 text-sm text-muted">
            This area is separate from the public website. Sign in to manage catalogue,
            orders and store settings.
          </p>
          <label className="mt-6 block text-sm">
            <span className="text-muted">Email</span>
            <input
              required
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="admin-input mt-1"
            />
          </label>
          <label className="mt-3 block text-sm">
            <span className="text-muted">Password</span>
            <input
              required
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="admin-input mt-1"
            />
          </label>
          {loginError && <p className="mt-3 text-sm text-red-300">{loginError}</p>}
          <button type="submit" className="btn-gold mt-5 w-full !py-3">
            Sign in
          </button>
        </form>
      </div>
    );
  }

  if (!draft) {
    return (
      <div className="flex min-h-[calc(100dvh-4.75rem)] items-center justify-center px-4 text-center text-muted">
        {error || "Loading admin data..."}
      </div>
    );
  }

  const activeTab = tabs.find((item) => item.id === tab);
  const overviewOrders = paginate(draft.orders, pages.overviewOrders);
  const overviewProducts = paginate(draft.products, pages.overviewProducts);
  const productPage = paginate(filteredProducts, pages.products);
  const orderPage = paginate(filteredOrders, pages.orders);
  const brandPage = paginate([...brandFields], pages.brand);
  const websitePage = paginate([...contentFields], pages.website);
  const websiteStepPage = paginate(draft.content.homeSteps, pages.websiteSteps);
  const paymentPage = paginate([...paymentRows, ...authRows], pages.payments);
  const shippingPage = paginate(draft.shipping, pages.shipping);
  const referralSettingPage = paginate(referralRows, pages.referralSettings);
  const referralLevelPage = paginate(draft.referral.levels, pages.referralLevels);
  const principleRows = draft.referral.principles.map((value, index) => ({ index, value }));
  const referralPrinciplePage = paginate(principleRows, pages.referralPrinciples);
  const partnerPage = paginate([...partnerFields], pages.partner);
  const partnerReferralPage = paginate(draft.partnerPreview.referrals, pages.partnerReferrals);
  const memberPage = paginate(filteredMembers, pages.members);
  const attributionPage = paginate(draft.attributions, pages.attributions);
  const payoutPage = paginate(draft.payoutRequests, pages.payouts);
  const leadPoolPage = paginate(draft.leadPool, pages.leadPool);
  const leadRequestPage = paginate(draft.leadRequests, pages.leadRequests);
  const eligiblePage = paginate(eligible, pages.eligible);
  const availableLeads = draft.leadPool.filter((lead) => lead.status === "available").length;
  const memberPhone = (id: string) => draft.members.find((entry) => entry.id === id)?.phone || "";
  const rewardsReady = draft.referral.rewardsEnabled && draft.referral.rewardAmount > 0;

  return (
    <div className="flex min-h-[calc(100dvh-4.75rem)] lg:h-[calc(100dvh-4.75rem)] lg:overflow-hidden">
      {menuOpen && (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
          aria-label="Close menu"
          onClick={() => setMenuOpen(false)}
        />
      )}

      <aside
        className={`fixed top-0 bottom-[4.75rem] left-0 z-40 flex w-[min(84vw,280px)] flex-col border-r border-white/8 bg-navy-950/95 p-4 transition-transform lg:static lg:bottom-auto lg:w-[260px] lg:translate-x-0 ${
          menuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between gap-3 px-1">
          <div className="flex items-center gap-3">
            <span className="relative h-10 w-10 overflow-hidden rounded-full border border-gold-500/40">
              <Image src="/snn-logo.jpeg" alt="SNN Digital" fill className="object-cover" sizes="40px" />
            </span>
            <div>
              <p className="font-display text-xl gold-text">SNN Admin</p>
              <p className="text-[11px] uppercase tracking-[0.16em] text-muted">Operations</p>
            </div>
          </div>
          <button
            type="button"
            className="rounded-full border border-white/10 p-2 lg:hidden"
            onClick={() => setMenuOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={16} />
          </button>
        </div>

        <nav className="admin-scroll mt-6 flex flex-1 flex-col gap-1">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => openTab(item.id)}
              className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-sm transition ${
                tab === item.id
                  ? "bg-gold-500 text-navy-950"
                  : "text-silver/80 hover:bg-white/5 hover:text-white"
              }`}
            >
              <item.icon size={16} />
              <span className="flex-1">{item.label}</span>
              {Boolean(badges[item.id]) && (
                <span className="rounded-full bg-red-500 px-2 py-0.5 text-[11px] font-semibold text-white">
                  {badges[item.id]}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="mt-4 space-y-2 border-t border-white/8 pt-4">
          <Link
            href="/admin/catalog"
            className="flex items-center gap-2 rounded-2xl px-3 py-2.5 text-sm text-silver/80 hover:bg-white/5"
          >
            <BookOpen size={16} />
            Catalog
          </Link>
          <Link
            href="/"
            className="flex items-center gap-2 rounded-2xl px-3 py-2.5 text-sm text-silver/80 hover:bg-white/5"
          >
            <ExternalLink size={16} />
            View website
          </Link>
          <button
            type="button"
            onClick={logout}
            className="flex w-full items-center gap-2 rounded-2xl px-3 py-2.5 text-sm text-silver/80 hover:bg-white/5"
          >
            <LogOut size={16} />
            Logout
          </button>
        </div>
      </aside>

      <div className="flex min-h-[calc(100dvh-4.75rem)] min-w-0 flex-1 flex-col lg:h-[calc(100dvh-4.75rem)] lg:overflow-hidden">
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-white/8 bg-navy-950/70 px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              className="rounded-full border border-white/10 p-2 lg:hidden"
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={16} />
            </button>
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-[0.16em] text-gold-400">Admin console</p>
              <h1 className="truncate font-display text-2xl text-white sm:text-3xl">
                {activeTab?.label}
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {dirty && (
              <span className="hidden rounded-full border border-gold-500/30 bg-gold-500/10 px-3 py-1 text-xs text-gold-400 sm:inline">
                Unsaved changes
              </span>
            )}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotesOpen((open) => !open)}
                className="btn-outline relative !px-3 !py-2 text-sm"
                aria-label={unreadNotes > 0 ? `${unreadNotes} new notifications` : "Notifications"}
                aria-expanded={notesOpen}
              >
                <Bell size={15} />
                {unreadNotes > 0 && (
                  <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[11px] font-bold text-white">
                    {unreadNotes}
                  </span>
                )}
              </button>
              {notesOpen && (
                <div className="absolute right-0 top-full z-50 mt-2 flex max-h-[70dvh] w-[min(92vw,380px)] flex-col rounded-3xl border border-white/10 bg-navy-900 shadow-2xl">
                  <div className="flex items-center justify-between gap-2 border-b border-white/8 px-4 py-3">
                    <p className="text-sm font-semibold text-white">Notifications</p>
                    {unreadNotes > 0 && (
                      <button
                        type="button"
                        className="text-xs text-gold-400 underline"
                        onClick={() => adminAction("/api/admin/notifications", "PATCH", {})}
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="admin-scroll flex-1 p-2">
                    {adminNotes.length === 0 && (
                      <p className="px-3 py-4 text-sm text-muted">No notifications yet.</p>
                    )}
                    {adminNotes.slice(0, 40).map((note) => (
                      <button
                        key={note.id}
                        type="button"
                        onClick={() => {
                          if (!note.read) {
                            adminAction("/api/admin/notifications", "PATCH", { ids: [note.id] });
                          }
                          openLink(note.link);
                        }}
                        className={`mb-1 block w-full rounded-2xl px-3 py-2.5 text-left text-sm hover:bg-white/5 ${
                          note.read ? "" : "bg-gold-500/10"
                        }`}
                      >
                        <span className="flex items-center justify-between gap-2 text-white">
                          {note.title}
                          {!note.read && <span className="h-2 w-2 shrink-0 rounded-full bg-red-500" />}
                        </span>
                        <span className="mt-0.5 block text-xs text-muted">{note.body}</span>
                        <span className="mt-0.5 block text-[11px] text-muted/70">
                          {new Date(note.createdAt).toLocaleString("en-IN", {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => reloadRef.current()}
              className="btn-outline !px-3 !py-2 text-sm"
              aria-label="Refresh data"
              title="Refresh data"
            >
              <RefreshCw size={15} />
            </button>
            <button
              type="button"
              onClick={() => save()}
              disabled={saving}
              className="btn-gold !px-4 !py-2 text-sm"
            >
              {saving ? "Saving..." : "Save"}
            </button>
          </div>
        </header>

        <div className="flex min-h-0 flex-1 flex-col px-4 py-4 sm:px-5">
          {(usingDefaults || driver !== "postgres" || message || error) && (
            <div className="mb-3 shrink-0 space-y-2">
              {usingDefaults && (
                <p className="rounded-2xl border border-gold-500/30 bg-gold-500/10 px-3 py-2 text-xs text-gold-400 sm:text-sm">
                  Admin is using default login secrets. Set ADMIN_EMAIL, ADMIN_PASSWORD and
                  SESSION_SECRET before sharing this console.
                </p>
              )}
              {driver !== "postgres" && (
                <p className="rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-muted sm:text-sm">
                  Local file store is active. Live DigitalOcean uses PostgreSQL.
                </p>
              )}
              {message && <p className="text-sm text-emerald-400">{message}</p>}
              {error && <p className="text-sm text-red-300">{error}</p>}
            </div>
          )}

          {tab === "overview" && (
            <div className="grid min-h-0 flex-1 gap-4 lg:grid-rows-[auto_minmax(0,1fr)]">
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {stats.map((stat) => (
                  <button
                    key={stat.label}
                    type="button"
                    onClick={() => {
                      if (stat.panel) setMemberPanel(stat.panel);
                      openTab(stat.target);
                    }}
                    className={`rounded-3xl border p-4 text-left transition hover:border-gold-500/50 ${
                      stat.alert ? "border-gold-500/60 bg-gold-500/10" : "border-white/8 bg-navy-800/45"
                    }`}
                  >
                    <p className="text-xs uppercase tracking-[0.14em] text-muted">{stat.label}</p>
                    <p className="mt-1 font-display text-2xl text-white sm:text-3xl">{stat.value}</p>
                  </button>
                ))}
              </div>
              <div className="grid min-h-0 gap-4 lg:grid-cols-2">
                <section className="flex min-h-[240px] flex-col rounded-3xl border border-white/8 bg-navy-800/35 lg:min-h-0">
                  <div className="px-4 py-3 text-sm font-semibold text-white">Recent orders</div>
                  <div className="admin-scroll flex-1 px-2">
                    <table className="w-full min-w-[520px] text-left text-sm">
                      <thead className="sticky top-0 bg-navy-800 text-xs uppercase tracking-[0.12em] text-muted">
                        <tr>
                          <th className="px-3 py-2 font-medium">Order</th>
                          <th className="px-3 py-2 font-medium">Customer</th>
                          <th className="px-3 py-2 font-medium">Total</th>
                          <th className="px-3 py-2 font-medium">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {overviewOrders.rows.map((order) => (
                          <tr key={order.id} className="border-t border-white/8">
                            <td className="px-3 py-2 text-white">{order.id}</td>
                            <td className="px-3 py-2">{order.customerName}</td>
                            <td className="px-3 py-2">{formatINR(order.total)}</td>
                            <td className="px-3 py-2">
                              <ActionButtons
                                onEdit={() => {
                                  setTab("orders");
                                  setOrderEditor(order);
                                }}
                                onDelete={() =>
                                  setConfirmDelete({
                                    title: "Delete order",
                                    detail: order.id,
                                    onConfirm: () =>
                                      setDraft({
                                        ...draft,
                                        orders: draft.orders.filter((entry) => entry.id !== order.id),
                                      }),
                                  })
                                }
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <PaginationBar
                    page={overviewOrders.page}
                    totalPages={overviewOrders.totalPages}
                    total={overviewOrders.total}
                    onPage={(page) => setPage("overviewOrders", page)}
                  />
                </section>
                <section className="flex min-h-[240px] flex-col rounded-3xl border border-white/8 bg-navy-800/35 lg:min-h-0">
                  <div className="px-4 py-3 text-sm font-semibold text-white">Catalogue</div>
                  <div className="admin-scroll flex-1 px-2">
                    <table className="w-full min-w-[520px] text-left text-sm">
                      <thead className="sticky top-0 bg-navy-800 text-xs uppercase tracking-[0.12em] text-muted">
                        <tr>
                          <th className="px-3 py-2 font-medium">Product</th>
                          <th className="px-3 py-2 font-medium">Price</th>
                          <th className="px-3 py-2 font-medium">Stock</th>
                          <th className="px-3 py-2 font-medium">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {overviewProducts.rows.map((product) => (
                          <tr key={product.id} className="border-t border-white/8">
                            <td className="px-3 py-2 text-white">{product.name}</td>
                            <td className="px-3 py-2">{formatINR(product.price)}</td>
                            <td className="px-3 py-2">{product.stock}</td>
                            <td className="px-3 py-2">
                              <ActionButtons
                                onEdit={() => {
                                  setTab("products");
                                  setProductEditor(product);
                                }}
                                onDelete={() =>
                                  setConfirmDelete({
                                    title: "Delete product",
                                    detail: product.name,
                                    onConfirm: () =>
                                      setDraft({
                                        ...draft,
                                        products: draft.products.filter(
                                          (entry) => entry.id !== product.id,
                                        ),
                                      }),
                                  })
                                }
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <PaginationBar
                    page={overviewProducts.page}
                    totalPages={overviewProducts.totalPages}
                    total={overviewProducts.total}
                    onPage={(page) => setPage("overviewProducts", page)}
                  />
                </section>
              </div>
            </div>
          )}

          {tab === "products" && (
            <section className="flex min-h-[320px] flex-1 flex-col rounded-3xl border border-white/8 bg-navy-800/35 lg:min-h-0">
              <div className="flex flex-wrap items-center gap-2 px-4 py-3">
                <label className="relative min-w-[180px] flex-1">
                  <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                  <input
                    value={productQuery}
                    onChange={(event) => {
                      setProductQuery(event.target.value);
                      setPage("products", 1);
                    }}
                    placeholder="Search products"
                    className="admin-input !py-2 !pl-9"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => setProductEditor(emptyProduct())}
                  className="btn-outline !px-3 !py-2 text-sm"
                >
                  <Plus size={15} />
                  Add product
                </button>
              </div>
              <div className="admin-scroll flex-1 px-2">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead className="sticky top-0 bg-navy-800 text-xs uppercase tracking-[0.12em] text-muted">
                    <tr>
                      <th className="px-3 py-2 font-medium">Product</th>
                      <th className="px-3 py-2 font-medium">Category</th>
                      <th className="px-3 py-2 font-medium">Price</th>
                      <th className="px-3 py-2 font-medium">Stock</th>
                      <th className="px-3 py-2 font-medium">Featured</th>
                      <th className="px-3 py-2 font-medium">Status</th>
                      <th className="px-3 py-2 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {productPage.rows.map((product) => (
                      <tr key={product.id} className="border-t border-white/8">
                        <td className="px-3 py-2.5 text-white">
                          <div className="flex items-center gap-3">
                            <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-navy-950">
                              {product.images[0] && <ProductPhoto src={product.images[0]} alt="" />}
                            </span>
                            {product.name}
                          </div>
                        </td>
                        <td className="px-3 py-2.5">{product.category}</td>
                        <td className="px-3 py-2.5">{formatINR(product.price)}</td>
                        <td className="px-3 py-2.5">{product.stock}</td>
                        <td className="px-3 py-2.5">{product.featured ? "Yes" : "No"}</td>
                        <td className="px-3 py-2.5">{product.active ? "Active" : "Hidden"}</td>
                        <td className="px-3 py-2.5">
                          <ActionButtons
                            onEdit={() => setProductEditor(product)}
                            onDelete={() =>
                              setConfirmDelete({
                                title: "Delete product",
                                detail: product.name,
                                onConfirm: () =>
                                  setDraft({
                                    ...draft,
                                    products: draft.products.filter(
                                      (entry) => entry.id !== product.id,
                                    ),
                                  }),
                              })
                            }
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <PaginationBar
                page={productPage.page}
                totalPages={productPage.totalPages}
                total={productPage.total}
                onPage={(page) => setPage("products", page)}
              />
            </section>
          )}

          {tab === "orders" && (
            <section className="flex min-h-[320px] flex-1 flex-col rounded-3xl border border-white/8 bg-navy-800/35 lg:min-h-0">
              <div className="flex flex-wrap items-center gap-2 px-4 py-3">
                <label className="relative min-w-[180px] flex-1">
                  <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                  <input
                    value={orderQuery}
                    onChange={(event) => {
                      setOrderQuery(event.target.value);
                      setPage("orders", 1);
                    }}
                    placeholder="Search orders, customer or status"
                    className="admin-input !py-2 !pl-9"
                  />
                </label>
                <button
                  type="button"
                  className="btn-outline !px-3 !py-2 text-sm"
                  onClick={() =>
                    setOrderEditor({
                      id: `ORD-${Date.now().toString().slice(-8)}`,
                      createdAt: new Date().toISOString(),
                      customerName: "New customer",
                      customerEmail: "customer@snndigital.demo",
                      items: [],
                      subtotal: 0,
                      shipping: 0,
                      total: 0,
                      status: "pending_payment",
                      paymentProvider: "mock",
                    })
                  }
                >
                  <Plus size={15} />
                  Add order
                </button>
              </div>
              <div className="admin-scroll flex-1 px-2">
                <table className="w-full min-w-[860px] text-left text-sm">
                  <thead className="sticky top-0 bg-navy-800 text-xs uppercase tracking-[0.12em] text-muted">
                    <tr>
                      <th className="px-3 py-2 font-medium">Order</th>
                      <th className="px-3 py-2 font-medium">Date</th>
                      <th className="px-3 py-2 font-medium">Customer</th>
                      <th className="px-3 py-2 font-medium">Email</th>
                      <th className="px-3 py-2 font-medium">Total</th>
                      <th className="px-3 py-2 font-medium">Status</th>
                      <th className="px-3 py-2 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orderPage.rows.map((order) => (
                      <tr key={order.id} className="border-t border-white/8">
                        <td className="px-3 py-2.5 text-white">{order.id}</td>
                        <td className="px-3 py-2.5">
                          {new Date(order.createdAt).toLocaleDateString("en-IN")}
                        </td>
                        <td className="px-3 py-2.5">{order.customerName}</td>
                        <td className="px-3 py-2.5">{order.customerEmail}</td>
                        <td className="px-3 py-2.5">{formatINR(order.total)}</td>
                        <td className="px-3 py-2.5">{order.status}</td>
                        <td className="px-3 py-2.5">
                          <ActionButtons
                            onEdit={() => setOrderEditor(order)}
                            onDelete={() =>
                              setConfirmDelete({
                                title: "Delete order",
                                detail: order.id,
                                onConfirm: () =>
                                  setDraft({
                                    ...draft,
                                    orders: draft.orders.filter((entry) => entry.id !== order.id),
                                  }),
                              })
                            }
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <PaginationBar
                page={orderPage.page}
                totalPages={orderPage.totalPages}
                total={orderPage.total}
                onPage={(page) => setPage("orders", page)}
              />
            </section>
          )}

          {tab === "brand" && (
            <section className="flex min-h-[320px] flex-1 flex-col rounded-3xl border border-white/8 bg-navy-800/35 lg:min-h-0">
              <div className="admin-scroll flex-1 px-2 pt-2">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead className="sticky top-0 bg-navy-800 text-xs uppercase tracking-[0.12em] text-muted">
                    <tr>
                      <th className="px-3 py-2 font-medium">Field</th>
                      <th className="px-3 py-2 font-medium">Value</th>
                      <th className="px-3 py-2 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {brandPage.rows.map(([key, label]) => (
                      <tr key={key} className="border-t border-white/8">
                        <td className="px-3 py-2.5 text-white">{label}</td>
                        <td className="px-3 py-2.5">{draft.brand[key]}</td>
                        <td className="px-3 py-2.5">
                          <ActionButtons
                            onEdit={() => setBrandEditor(key)}
                            onDelete={() =>
                              setConfirmDelete({
                                title: "Reset brand field",
                                detail: label,
                                onConfirm: () =>
                                  setDraft({
                                    ...draft,
                                    brand: {
                                      ...draft.brand,
                                      [key]: defaultStore.brand[key],
                                    },
                                  }),
                              })
                            }
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <PaginationBar
                page={brandPage.page}
                totalPages={brandPage.totalPages}
                total={brandPage.total}
                onPage={(page) => setPage("brand", page)}
              />
            </section>
          )}

          {tab === "website" && (
            <div className="flex min-h-0 flex-1 flex-col gap-4">
              <section className="rounded-3xl border border-white/8 bg-navy-800/35 p-4">
                <p className="text-sm font-semibold text-white">Home video</p>
                <p className="mt-1 text-xs text-muted">
                  Upload an MP4 or WEBM up to 20 MB, or paste a video link and click Load. Then press Save.
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <label className="btn-outline cursor-pointer !px-3 !py-2 text-sm">
                    {videoUploading ? "Uploading..." : "Upload video"}
                    <input
                      type="file"
                      accept="video/mp4,video/webm"
                      disabled={videoUploading}
                      className="sr-only"
                      onChange={async (event) => {
                        const file = event.target.files?.[0];
                        event.target.value = "";
                        if (!file) return;
                        setVideoError("");
                        setVideoUploading(true);
                        try {
                          const body = new FormData();
                          body.append("file", file);
                          const response = await fetch("/api/admin/media", { method: "POST", body });
                          const data = await response.json().catch(() => ({}));
                          if (!response.ok || !data.url) {
                            throw new Error(data.error || "Could not upload the video");
                          }
                          setDraft({
                            ...draft,
                            content: { ...draft.content, homeVideoUrl: data.url },
                          });
                          setVideoLink(data.url);
                          setMessage("Video uploaded. Press Save to show it on the home page.");
                        } catch (uploadError) {
                          setVideoError(
                            uploadError instanceof Error ? uploadError.message : "Could not upload the video",
                          );
                        } finally {
                          setVideoUploading(false);
                        }
                      }}
                    />
                  </label>
                  <input
                    value={videoLink}
                    onChange={(event) => setVideoLink(event.target.value)}
                    placeholder="Or paste a YouTube, Vimeo or MP4 link"
                    className="admin-input min-w-[220px] flex-1 !py-2"
                  />
                  <button
                    type="button"
                    className="btn-gold !px-3 !py-2 text-sm"
                    onClick={() => {
                      try {
                        const url = readableVideoUrl(videoLink);
                        if (!url) {
                          setVideoError("Paste a video link first");
                          return;
                        }
                        setVideoError("");
                        setDraft({
                          ...draft,
                          content: { ...draft.content, homeVideoUrl: url },
                        });
                        setMessage("Video link loaded. Press Save to show it on the home page.");
                      } catch (linkError) {
                        setVideoError(linkError instanceof Error ? linkError.message : "Could not load that link");
                      }
                    }}
                  >
                    Load
                  </button>
                  {draft.content.homeVideoUrl && (
                    <button
                      type="button"
                      className="rounded-full border border-red-400/20 px-3 py-2 text-xs text-red-300"
                      onClick={() => {
                        setDraft({
                          ...draft,
                          content: { ...draft.content, homeVideoUrl: "" },
                        });
                        setVideoLink("");
                        setMessage("Video removed. Press Save to update the home page.");
                      }}
                    >
                      Remove
                    </button>
                  )}
                </div>
                {videoError && <p className="mt-2 text-sm text-red-300">{videoError}</p>}
                {draft.content.homeVideoUrl && (
                  <div className="mt-3 aspect-video max-w-xl overflow-hidden rounded-2xl border border-white/10">
                    <HomeVideo url={draft.content.homeVideoUrl} title="Home video preview" />
                  </div>
                )}
              </section>
              <div className="grid min-h-0 flex-1 gap-4 lg:grid-rows-2">
              <section className="flex min-h-[220px] flex-col rounded-3xl border border-white/8 bg-navy-800/35 lg:min-h-0">
                <div className="px-4 py-3 text-sm font-semibold text-white">Website copy</div>
                <div className="admin-scroll flex-1 px-2">
                  <table className="w-full min-w-[640px] text-left text-sm">
                    <thead className="sticky top-0 bg-navy-800 text-xs uppercase tracking-[0.12em] text-muted">
                      <tr>
                        <th className="px-3 py-2 font-medium">Field</th>
                        <th className="px-3 py-2 font-medium">Value</th>
                        <th className="px-3 py-2 font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {websitePage.rows.map(([key, label]) => (
                        <tr key={key} className="border-t border-white/8">
                          <td className="px-3 py-2.5 text-white">{label}</td>
                          <td className="px-3 py-2.5">{draft.content[key]}</td>
                          <td className="px-3 py-2.5">
                            <ActionButtons
                              onEdit={() => setContentEditor(key)}
                              onDelete={() =>
                                setConfirmDelete({
                                  title: "Reset website field",
                                  detail: label,
                                  onConfirm: () =>
                                    setDraft({
                                      ...draft,
                                      content: {
                                        ...draft.content,
                                        [key]: defaultStore.content[key],
                                      },
                                    }),
                                })
                              }
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <PaginationBar
                  page={websitePage.page}
                  totalPages={websitePage.totalPages}
                  total={websitePage.total}
                  onPage={(page) => setPage("website", page)}
                />
              </section>
              <section className="flex min-h-[220px] flex-col rounded-3xl border border-white/8 bg-navy-800/35 lg:min-h-0">
                <div className="flex items-center justify-between px-4 py-3">
                  <p className="text-sm font-semibold text-white">Home journey steps</p>
                  <button
                    type="button"
                    className="btn-outline !px-3 !py-2 text-sm"
                    onClick={() =>
                      setStepEditor({
                        id: `step-${Date.now().toString(36)}`,
                        icon: "shop",
                        title: "New step",
                        text: "Describe this step",
                      })
                    }
                  >
                    <Plus size={15} />
                    Add step
                  </button>
                </div>
                <div className="admin-scroll flex-1 px-2">
                  <table className="w-full min-w-[640px] text-left text-sm">
                    <thead className="sticky top-0 bg-navy-800 text-xs uppercase tracking-[0.12em] text-muted">
                      <tr>
                        <th className="px-3 py-2 font-medium">Title</th>
                        <th className="px-3 py-2 font-medium">Text</th>
                        <th className="px-3 py-2 font-medium">Icon</th>
                        <th className="px-3 py-2 font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {websiteStepPage.rows.map((step) => (
                        <tr key={step.id} className="border-t border-white/8">
                          <td className="px-3 py-2.5 text-white">{step.title}</td>
                          <td className="px-3 py-2.5">{step.text}</td>
                          <td className="px-3 py-2.5">{step.icon}</td>
                          <td className="px-3 py-2.5">
                            <ActionButtons
                              onEdit={() => setStepEditor(step)}
                              onDelete={() =>
                                setConfirmDelete({
                                  title: "Delete step",
                                  detail: step.title,
                                  onConfirm: () =>
                                    setDraft({
                                      ...draft,
                                      content: {
                                        ...draft.content,
                                        homeSteps: draft.content.homeSteps.filter(
                                          (entry) => entry.id !== step.id,
                                        ),
                                      },
                                    }),
                                })
                              }
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <PaginationBar
                  page={websiteStepPage.page}
                  totalPages={websiteStepPage.totalPages}
                  total={websiteStepPage.total}
                  onPage={(page) => setPage("websiteSteps", page)}
                />
              </section>
              </div>
            </div>
          )}

          {tab === "payments" && (
            <section className="flex min-h-[280px] flex-1 flex-col rounded-3xl border border-white/8 bg-navy-800/35 lg:min-h-0">
              <div className="admin-scroll flex-1 px-2 pt-2">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead className="sticky top-0 bg-navy-800 text-xs uppercase tracking-[0.12em] text-muted">
                    <tr>
                      <th className="px-3 py-2 font-medium">Setting</th>
                      <th className="px-3 py-2 font-medium">Value</th>
                      <th className="px-3 py-2 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paymentPage.rows.map((row) => (
                      <tr key={row.id} className="border-t border-white/8">
                        <td className="px-3 py-2.5 text-white">{row.label}</td>
                        <td className="px-3 py-2.5">{row.value}</td>
                        <td className="px-3 py-2.5">
                          <ActionButtons
                            onEdit={() => {
                              if (
                                row.id === "otpSignupEnabled" ||
                                row.id === "otpLoginEnabled" ||
                                row.id === "otpProvider"
                              ) {
                                setAuthEditor(row.id);
                                return;
                              }
                              setPaymentEditor(
                                row.id as "provider" | "displayName" | "testMode",
                              );
                            }}
                            onDelete={() =>
                              setConfirmDelete({
                                title: "Reset setting",
                                detail: row.label,
                                onConfirm: () => {
                                  if (
                                    row.id === "otpSignupEnabled" ||
                                    row.id === "otpLoginEnabled" ||
                                    row.id === "otpProvider"
                                  ) {
                                    setDraft({
                                      ...draft,
                                      auth: {
                                        ...draft.auth,
                                        [row.id]: defaultStore.auth[row.id],
                                      },
                                    });
                                    return;
                                  }
                                  const paymentKey = row.id as
                                    | "provider"
                                    | "displayName"
                                    | "testMode";
                                  setDraft({
                                    ...draft,
                                    payment: {
                                      ...draft.payment,
                                      [paymentKey]: defaultStore.payment[paymentKey],
                                    },
                                  });
                                },
                              })
                            }
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="px-4 py-2 text-xs text-muted">
                Razorpay keys: {paymentsReady.razorpay ? "ready" : "not added yet"}. Stripe keys:{" "}
                {paymentsReady.stripe ? "ready" : "not added yet"}. Keep mobile OTP off until
                the SMS package is purchased. Secrets stay in DigitalOcean env.
              </p>
              <PaginationBar
                page={paymentPage.page}
                totalPages={paymentPage.totalPages}
                total={paymentPage.total}
                onPage={(page) => setPage("payments", page)}
              />
            </section>
          )}

          {tab === "shipping" && (
            <section className="flex min-h-[280px] flex-1 flex-col rounded-3xl border border-white/8 bg-navy-800/35 lg:min-h-0">
              <div className="flex justify-end px-4 py-3">
                <button
                  type="button"
                  className="btn-outline !px-3 !py-2 text-sm"
                  onClick={() =>
                    setShippingEditor({
                      id: `ship-${Date.now().toString(36)}`,
                      label: "New shipping rule",
                      fee: 79,
                      eta: "3–5 business days",
                      freeAbove: 2499,
                    })
                  }
                >
                  <Plus size={15} />
                  Add rule
                </button>
              </div>
              <div className="admin-scroll flex-1 px-2">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead className="sticky top-0 bg-navy-800 text-xs uppercase tracking-[0.12em] text-muted">
                    <tr>
                      <th className="px-3 py-2 font-medium">Label</th>
                      <th className="px-3 py-2 font-medium">Fee</th>
                      <th className="px-3 py-2 font-medium">Free above</th>
                      <th className="px-3 py-2 font-medium">ETA</th>
                      <th className="px-3 py-2 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {shippingPage.rows.map((rule) => (
                      <tr key={rule.id} className="border-t border-white/8">
                        <td className="px-3 py-2.5 text-white">{rule.label}</td>
                        <td className="px-3 py-2.5">{formatINR(rule.fee)}</td>
                        <td className="px-3 py-2.5">{formatINR(rule.freeAbove ?? 0)}</td>
                        <td className="px-3 py-2.5">{rule.eta}</td>
                        <td className="px-3 py-2.5">
                          <ActionButtons
                            onEdit={() => setShippingEditor(rule)}
                            onDelete={() =>
                              setConfirmDelete({
                                title: "Delete shipping rule",
                                detail: rule.label,
                                onConfirm: () =>
                                  setDraft({
                                    ...draft,
                                    shipping: draft.shipping.filter((entry) => entry.id !== rule.id),
                                  }),
                              })
                            }
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <PaginationBar
                page={shippingPage.page}
                totalPages={shippingPage.totalPages}
                total={shippingPage.total}
                onPage={(page) => setPage("shipping", page)}
              />
            </section>
          )}

          {tab === "referral" && (
            <div className="flex min-h-0 flex-1 flex-col gap-3">
              <div className="flex shrink-0 flex-wrap gap-2">
                {referralPanels.map((panel) => (
                  <button
                    key={panel.id}
                    type="button"
                    onClick={() => setReferralPanel(panel.id)}
                    className={`rounded-full px-4 py-2 text-sm transition ${
                      referralPanel === panel.id
                        ? "bg-gold-500 text-navy-950"
                        : "border border-white/10 bg-white/5 text-silver/80 hover:border-gold-500/40"
                    }`}
                  >
                    {panel.label}
                  </button>
                ))}
              </div>
              {referralPanel === "settings" && (
              <section className="flex min-h-[320px] flex-1 flex-col rounded-3xl border border-white/8 bg-navy-800/35 lg:min-h-0">
                <div className="admin-scroll flex-1 px-2 pt-2">
                  <table className="w-full min-w-[640px] text-left text-sm">
                    <thead className="sticky top-0 bg-navy-800 text-xs uppercase tracking-[0.12em] text-muted">
                      <tr>
                        <th className="px-3 py-2 font-medium">Setting</th>
                        <th className="px-3 py-2 font-medium">Value</th>
                        <th className="px-3 py-2 font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {referralSettingPage.rows.map((row) => (
                        <tr key={row.id} className="border-t border-white/8">
                          <td className="px-3 py-2.5 text-white">{row.label}</td>
                          <td className="px-3 py-2.5">{row.value}</td>
                          <td className="px-3 py-2.5">
                            <ActionButtons
                              onEdit={() => setReferralEditor(row.id)}
                              onDelete={() =>
                                setConfirmDelete({
                                  title: "Reset referral setting",
                                  detail: row.label,
                                  onConfirm: () =>
                                    setDraft({
                                      ...draft,
                                      referral: {
                                        ...draft.referral,
                                        [row.id]: defaultStore.referral[row.id],
                                      },
                                    }),
                                })
                              }
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <PaginationBar
                  page={referralSettingPage.page}
                  totalPages={referralSettingPage.totalPages}
                  total={referralSettingPage.total}
                  onPage={(page) => setPage("referralSettings", page)}
                />
              </section>
              )}
              {referralPanel === "levels" && (
              <section className="flex min-h-[320px] flex-1 flex-col rounded-3xl border border-white/8 bg-navy-800/35 lg:min-h-0">
                <div className="admin-scroll flex-1 px-2 pt-2">
                  <table className="w-full min-w-[640px] text-left text-sm">
                    <thead className="sticky top-0 bg-navy-800 text-xs uppercase tracking-[0.12em] text-muted">
                      <tr>
                        <th className="px-3 py-2 font-medium">Level</th>
                        <th className="px-3 py-2 font-medium">People</th>
                        <th className="px-3 py-2 font-medium">Public label</th>
                        <th className="px-3 py-2 font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {referralLevelPage.rows.map((level) => (
                        <tr key={level.level} className="border-t border-white/8">
                          <td className="px-3 py-2.5 text-white">Level {level.level}</td>
                          <td className="px-3 py-2.5">{level.people}</td>
                          <td className="px-3 py-2.5">{level.label}</td>
                          <td className="px-3 py-2.5">
                            <ActionButtons
                              onEdit={() => setLevelEditor(level)}
                              onDelete={() =>
                                setConfirmDelete({
                                  title: "Reset level",
                                  detail: `Level ${level.level}`,
                                  onConfirm: () =>
                                    setDraft({
                                      ...draft,
                                      referral: {
                                        ...draft.referral,
                                        levels: draft.referral.levels.map((entry) =>
                                          entry.level === level.level
                                            ? defaultStore.referral.levels.find(
                                                (item) => item.level === level.level,
                                              ) || entry
                                            : entry,
                                        ),
                                      },
                                    }),
                                })
                              }
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <PaginationBar
                  page={referralLevelPage.page}
                  totalPages={referralLevelPage.totalPages}
                  total={referralLevelPage.total}
                  onPage={(page) => setPage("referralLevels", page)}
                />
              </section>
              )}
              {referralPanel === "principles" && (
              <section className="flex min-h-[320px] flex-1 flex-col rounded-3xl border border-white/8 bg-navy-800/35 lg:min-h-0">
                <div className="flex items-center justify-between px-4 py-3">
                  <p className="text-sm font-semibold text-white">Public principles</p>
                  <button
                    type="button"
                    className="btn-outline !px-3 !py-2 text-sm"
                    onClick={() =>
                      setPrincipleEditor({
                        index: draft.referral.principles.length,
                        value: "New principle",
                      })
                    }
                  >
                    <Plus size={15} />
                    Add principle
                  </button>
                </div>
                <div className="admin-scroll flex-1 px-2">
                  <table className="w-full min-w-[640px] text-left text-sm">
                    <thead className="sticky top-0 bg-navy-800 text-xs uppercase tracking-[0.12em] text-muted">
                      <tr>
                        <th className="px-3 py-2 font-medium">Principle</th>
                        <th className="px-3 py-2 font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {referralPrinciplePage.rows.map((row) => (
                        <tr key={`${row.index}-${row.value}`} className="border-t border-white/8">
                          <td className="px-3 py-2.5 text-white">{row.value}</td>
                          <td className="px-3 py-2.5">
                            <ActionButtons
                              onEdit={() => setPrincipleEditor(row)}
                              onDelete={() =>
                                setConfirmDelete({
                                  title: "Delete principle",
                                  detail: row.value,
                                  onConfirm: () =>
                                    setDraft({
                                      ...draft,
                                      referral: {
                                        ...draft.referral,
                                        principles: draft.referral.principles.filter(
                                          (_entry, index) => index !== row.index,
                                        ),
                                      },
                                    }),
                                })
                              }
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <PaginationBar
                  page={referralPrinciplePage.page}
                  totalPages={referralPrinciplePage.totalPages}
                  total={referralPrinciplePage.total}
                  onPage={(page) => setPage("referralPrinciples", page)}
                />
              </section>
              )}
            </div>
          )}

          {tab === "members" && (
            <div className="flex min-h-0 flex-1 flex-col gap-4">
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ["members", "Registered members"],
                    ["attributions", "Referral tracking"],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setMemberPanel(id)}
                    className={`rounded-full px-4 py-2 text-sm ${
                      memberPanel === id ? "bg-gold-500 text-navy-950" : "bg-white/5 text-silver"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {memberPanel === "members" && (
              <section className="flex min-h-[320px] flex-1 flex-col rounded-3xl border border-white/8 bg-navy-800/35 lg:min-h-0">
                <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                  <p className="text-sm font-semibold text-white">Registered members</p>
                  <label className="relative">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                    <input
                      value={memberQuery}
                      onChange={(event) => setMemberQuery(event.target.value)}
                      placeholder="Search members"
                      className="admin-input !py-2 pl-8"
                    />
                  </label>
                </div>
                <div className="admin-scroll flex-1 px-2">
                  <table className="w-full min-w-[980px] text-left text-sm">
                    <thead className="sticky top-0 bg-navy-800 text-xs uppercase tracking-[0.12em] text-muted">
                      <tr>
                        <th className="px-3 py-2 font-medium">Member</th>
                        <th className="px-3 py-2 font-medium">Profile</th>
                        <th className="px-3 py-2 font-medium">Code</th>
                        <th className="px-3 py-2 font-medium">Referred by</th>
                        <th className="px-3 py-2 font-medium">Qualified</th>
                        <th className="px-3 py-2 font-medium">Status</th>
                        <th className="px-3 py-2 font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {memberPage.rows.map((member: PublicMember) => {
                        const qualified = draft.attributions.filter(
                          (entry) => entry.referrerId === member.id && entry.qualified,
                        ).length;
                        return (
                          <tr key={member.id} className="border-t border-white/8">
                            <td className="px-3 py-2.5">
                              <p className="text-white">{member.name}</p>
                              <p className="text-xs text-muted">{member.email}</p>
                              <p className="text-xs text-muted">{member.phone || "No mobile"}</p>
                            </td>
                            <td className="px-3 py-2.5">
                              <p>
                                {member.age || "—"} · {member.gender || "—"}
                              </p>
                              <p className="text-xs text-muted">{member.location || "—"}</p>
                              <p className="text-xs text-muted">
                                UDID {member.udid ? `${member.udid.slice(0, 8)}…` : "—"}
                              </p>
                            </td>
                            <td className="px-3 py-2.5">{member.referralCode}</td>
                            <td className="px-3 py-2.5">{member.referredByCode || "—"}</td>
                            <td className="px-3 py-2.5">
                              {qualified} / {draft.referral.level1Cap}
                            </td>
                            <td className="px-3 py-2.5">{member.active ? "Active" : "Disabled"}</td>
                            <td className="px-3 py-2.5">
                              <div className="flex flex-wrap gap-2">
                                <button
                                  type="button"
                                  className="rounded-full border border-white/10 px-2.5 py-1 text-xs"
                                  onClick={() => setMemberEditor(member)}
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  title="See the referral contacts given to this member"
                                  className="rounded-full border border-white/10 px-2.5 py-1 text-xs"
                                  onClick={() => setLeadFocus({ memberId: member.id })}
                                >
                                  Contacts
                                </button>
                                <button
                                  type="button"
                                  className="rounded-full border border-white/10 px-2.5 py-1 text-xs"
                                  onClick={async () => {
                                    await fetch("/api/admin/members", {
                                      method: "PATCH",
                                      headers: { "Content-Type": "application/json" },
                                      body: JSON.stringify({ id: member.id, active: !member.active }),
                                    });
                                    await reloadAdminStore();
                                  }}
                                >
                                  {member.active ? "Disable" : "Enable"}
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <PaginationBar
                  page={memberPage.page}
                  totalPages={memberPage.totalPages}
                  total={memberPage.total}
                  onPage={(page) => setPage("members", page)}
                />
              </section>
              )}
              {memberPanel === "attributions" && (
              <section className="flex min-h-[320px] flex-1 flex-col rounded-3xl border border-white/8 bg-navy-800/35 lg:min-h-0">
                <div className="px-4 py-3 text-sm font-semibold text-white">Referral tracking</div>
                <div className="admin-scroll flex-1 px-2">
                  <table className="w-full min-w-[760px] text-left text-sm">
                    <thead className="sticky top-0 bg-navy-800 text-xs uppercase tracking-[0.12em] text-muted">
                      <tr>
                        <th className="px-3 py-2 font-medium">Date</th>
                        <th className="px-3 py-2 font-medium">Referrer</th>
                        <th className="px-3 py-2 font-medium">Joined member</th>
                        <th className="px-3 py-2 font-medium">Code</th>
                        <th className="px-3 py-2 font-medium">Source</th>
                        <th className="px-3 py-2 font-medium">Status</th>
                        <th className="px-3 py-2 font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {attributionPage.rows.map((entry) => (
                        <tr key={entry.id} className="border-t border-white/8">
                          <td className="px-3 py-2.5">
                            {new Date(entry.createdAt).toLocaleDateString("en-IN")}
                          </td>
                          <td className="px-3 py-2.5">
                            <p className="text-white">{memberLabel(entry.referrerId)}</p>
                            <p className="text-xs text-muted">{memberPhone(entry.referrerId)}</p>
                          </td>
                          <td className="px-3 py-2.5">
                            <p className="text-white">{memberLabel(entry.referredMemberId)}</p>
                            <p className="text-xs text-muted">{memberPhone(entry.referredMemberId)}</p>
                          </td>
                          <td className="px-3 py-2.5">{entry.codeUsed}</td>
                          <td className="px-3 py-2.5">{entry.source}</td>
                          <td className="px-3 py-2.5">{entry.qualified ? "Qualified" : "Pending"}</td>
                          <td className="px-3 py-2.5">
                            <button
                              type="button"
                              className="rounded-full border border-white/10 px-2.5 py-1 text-xs"
                              onClick={async () => {
                                await fetch("/api/admin/attributions", {
                                  method: "PATCH",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({
                                    id: entry.id,
                                    qualified: !entry.qualified,
                                  }),
                                });
                                await reloadAdminStore();
                              }}
                            >
                              {entry.qualified ? "Unqualify" : "Qualify"}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <PaginationBar
                  page={attributionPage.page}
                  totalPages={attributionPage.totalPages}
                  total={attributionPage.total}
                  onPage={(page) => setPage("attributions", page)}
                />
              </section>
              )}
            </div>
          )}

          {tab === "payouts" && (
            <div className="flex min-h-0 flex-1 flex-col gap-3">
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ["eligible", `Reached target (${eligible.length})`],
                    ["requests", `Payout requests (${draft.payoutRequests.length})`],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setRewardPanel(id)}
                    className={`rounded-full px-4 py-2 text-sm ${
                      rewardPanel === id ? "bg-gold-500 text-navy-950" : "bg-white/5 text-silver"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <p className="text-xs text-muted">
                Target: {draft.referral.level1Cap} qualified referrals · Reward:{" "}
                {formatINR(draft.referral.rewardAmount)}. Send the money from your bank or UPI, then
                use Mark paid to record the reference.
              </p>
              {!rewardsReady && (
                <p className="rounded-2xl border border-gold-500/30 bg-gold-500/10 px-3 py-2 text-xs text-gold-400">
                  Approval is locked. In Referral settings, turn Rewards on and set the reward
                  amount, then press Save.
                </p>
              )}
              {rewardPanel === "eligible" && (
              <section className="flex min-h-[320px] flex-1 flex-col rounded-3xl border border-white/8 bg-navy-800/35 lg:min-h-0">
                <div className="admin-scroll flex-1 px-2 pt-2">
                  <table className="w-full min-w-[760px] text-left text-sm">
                    <thead className="sticky top-0 bg-navy-800 text-xs uppercase tracking-[0.12em] text-muted">
                      <tr>
                        <th className="px-3 py-2 font-medium">Member</th>
                        <th className="px-3 py-2 font-medium">Referrals</th>
                        <th className="px-3 py-2 font-medium">Reward</th>
                        <th className="px-3 py-2 font-medium">Status</th>
                        <th className="px-3 py-2 font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {eligiblePage.rows.length === 0 && (
                        <tr>
                          <td className="px-3 py-4 text-muted" colSpan={5}>
                            No member has reached the target yet.
                          </td>
                        </tr>
                      )}
                      {eligiblePage.rows.map(({ member, count, payout }) => (
                        <tr key={member.id} className="border-t border-white/8">
                          <td className="px-3 py-2.5">
                            <p className="text-white">{memberLabel(member.id)}</p>
                            <p className="text-xs text-muted">{member.phone}</p>
                          </td>
                          <td className="px-3 py-2.5">
                            {count} / {draft.referral.level1Cap}
                          </td>
                          <td className="px-3 py-2.5">
                            {formatINR(payout?.amount ?? draft.referral.rewardAmount)}
                          </td>
                          <td className="px-3 py-2.5">
                            {!payout && "Waiting for approval"}
                            {payout?.status === "submitted" && "Member requested payment"}
                            {payout?.status === "approved" &&
                              (payout.accountNumber
                                ? "Approved, not paid"
                                : "Approved, waiting for bank details")}
                            {payout?.status === "paid" && `Paid · ${payout.paymentRef || ""}`}
                            {payout?.status === "rejected" && "Rejected"}
                          </td>
                          <td className="px-3 py-2.5">
                            {(!payout || payout.status === "rejected") && (
                              <button
                                type="button"
                                disabled={!rewardsReady}
                                className="btn-gold !px-3 !py-1.5 text-xs disabled:opacity-40"
                                onClick={() =>
                                  adminAction("/api/admin/payouts", "POST", { memberId: member.id })
                                }
                              >
                                Approve reward
                              </button>
                            )}
                            {payout?.status === "submitted" && (
                              <button
                                type="button"
                                className="btn-gold !px-3 !py-1.5 text-xs"
                                onClick={() =>
                                  adminAction("/api/admin/payouts", "PATCH", {
                                    id: payout.id,
                                    status: "approved",
                                  })
                                }
                              >
                                Approve
                              </button>
                            )}
                            {payout?.status === "approved" && (
                              <button
                                type="button"
                                className="btn-gold !px-3 !py-1.5 text-xs"
                                onClick={() => setPayoutEditor({ ...payout, status: "paid" })}
                              >
                                Mark paid
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <PaginationBar
                  page={eligiblePage.page}
                  totalPages={eligiblePage.totalPages}
                  total={eligiblePage.total}
                  onPage={(page) => setPage("eligible", page)}
                />
              </section>
              )}
              {rewardPanel === "requests" && (
              <section className="flex min-h-[320px] flex-1 flex-col rounded-3xl border border-white/8 bg-navy-800/35 lg:min-h-0">
                <div className="admin-scroll flex-1 px-2 pt-2">
                  <table className="w-full min-w-[860px] text-left text-sm">
                    <thead className="sticky top-0 bg-navy-800 text-xs uppercase tracking-[0.12em] text-muted">
                      <tr>
                        <th className="px-3 py-2 font-medium">Request</th>
                        <th className="px-3 py-2 font-medium">Member</th>
                        <th className="px-3 py-2 font-medium">Amount</th>
                        <th className="px-3 py-2 font-medium">Bank details</th>
                        <th className="px-3 py-2 font-medium">Status</th>
                        <th className="px-3 py-2 font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {payoutPage.rows.map((payout) => (
                        <tr key={payout.id} className="border-t border-white/8">
                          <td className="px-3 py-2.5 text-white">{payout.id}</td>
                          <td className="px-3 py-2.5">{memberLabel(payout.memberId)}</td>
                          <td className="px-3 py-2.5">{formatINR(payout.amount)}</td>
                          <td className="px-3 py-2.5">
                            {payout.accountNumber ? (
                              <>
                                <p>{payout.fullName} · {payout.bankName}</p>
                                <p className="text-xs text-muted">
                                  A/c {payout.accountNumber} · {payout.ifsc}
                                </p>
                              </>
                            ) : (
                              "Not provided yet"
                            )}
                          </td>
                          <td className="px-3 py-2.5">
                            {payout.status}
                            {payout.paymentRef ? <p className="text-xs text-muted">{payout.paymentRef}</p> : null}
                          </td>
                          <td className="px-3 py-2.5">
                            <div className="flex gap-2">
                              <button
                                type="button"
                                className="rounded-full border border-white/10 px-2.5 py-1 text-xs"
                                onClick={() => setPayoutEditor(payout)}
                              >
                                Review
                              </button>
                              {(payout.status === "submitted" || payout.status === "approved") && (
                                <button
                                  type="button"
                                  className="rounded-full border border-red-400/20 px-2.5 py-1 text-xs text-red-300"
                                  onClick={() =>
                                    setConfirmDelete({
                                      title: "Reject reward",
                                      detail: `${payout.id} · ${memberLabel(payout.memberId)}`,
                                      confirmLabel: "Reject",
                                      onConfirm: () => {
                                        adminAction("/api/admin/payouts", "PATCH", {
                                          id: payout.id,
                                          status: "rejected",
                                        });
                                      },
                                    })
                                  }
                                >
                                  Reject
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <PaginationBar
                  page={payoutPage.page}
                  totalPages={payoutPage.totalPages}
                  total={payoutPage.total}
                  onPage={(page) => setPage("payouts", page)}
                />
              </section>
              )}
            </div>
          )}

          {tab === "leads" && (
            <div className="grid min-h-0 flex-1 gap-4 lg:grid-rows-2">
              <section className="flex min-h-[280px] flex-col rounded-3xl border border-white/8 bg-navy-800/35 lg:min-h-0">
                <div className="flex items-center justify-between px-4 py-3">
                  <p className="text-sm font-semibold text-white">
                    Lead pool · {formatINR(draft.referral.leadCost)} each
                  </p>
                  <button
                    type="button"
                    className="btn-outline !px-3 !py-2 text-sm"
                    onClick={() =>
                      setLeadEditor({
                        id: "",
                        name: "",
                        phone: "",
                        email: "",
                        packageInterest: "Umrah package",
                        notes: "",
                        status: "available",
                        createdAt: new Date().toISOString(),
                      })
                    }
                  >
                    <Plus size={15} />
                    Add lead
                  </button>
                </div>
                <div className="admin-scroll flex-1 px-2">
                  <table className="w-full min-w-[760px] text-left text-sm">
                    <thead className="sticky top-0 bg-navy-800 text-xs uppercase tracking-[0.12em] text-muted">
                      <tr>
                        <th className="px-3 py-2 font-medium">Lead</th>
                        <th className="px-3 py-2 font-medium">Phone</th>
                        <th className="px-3 py-2 font-medium">Interest</th>
                        <th className="px-3 py-2 font-medium">Given to</th>
                        <th className="px-3 py-2 font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {leadPoolPage.rows.map((lead) => {
                        const owner = lead.assignedToMemberId
                          ? draft.members.find((member) => member.id === lead.assignedToMemberId)
                          : undefined;
                        const visibleToMember = Boolean(
                          owner &&
                            contactIsVisibleToMember(
                              draft.leadRequests.filter((request) => request.memberId === owner.id),
                              lead.id,
                            ),
                        );
                        const poolStatus = leadPoolStatusView(lead, owner?.name, visibleToMember);
                        return (
                        <tr key={lead.id} className="border-t border-white/8">
                          <td className="px-3 py-2.5 text-white">{lead.name}</td>
                          <td className="px-3 py-2.5">{lead.phone}</td>
                          <td className="px-3 py-2.5">{lead.packageInterest}</td>
                          <td className="px-3 py-2.5">
                            {owner ? (
                              <HoverTip text={poolStatus.tip}>
                                <button
                                  type="button"
                                  title={poolStatus.tip}
                                  className="text-left text-gold-400 underline decoration-gold-500/40"
                                  onClick={() => setLeadFocus({ memberId: owner.id })}
                                >
                                  {poolStatus.label}
                                </button>
                              </HoverTip>
                            ) : (
                              <HoverTip text={poolStatus.tip}>
                                <span title={poolStatus.tip} className="cursor-help">
                                  {poolStatus.label}
                                </span>
                              </HoverTip>
                            )}
                          </td>
                          <td className="px-3 py-2.5">
                            <ActionButtons
                              onEdit={() => setLeadEditor(lead)}
                              onDelete={() =>
                                setConfirmDelete({
                                  title: "Delete lead",
                                  detail: lead.name,
                                  onConfirm: async () => {
                                    const response = await fetch("/api/admin/leads", {
                                      method: "DELETE",
                                      headers: { "Content-Type": "application/json" },
                                      body: JSON.stringify({ id: lead.id }),
                                    });
                                    const data = await response.json();
                                    if (!response.ok) setError(data.error || "Could not delete lead");
                                    await reloadAdminStore();
                                  },
                                })
                              }
                            />
                          </td>
                        </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <PaginationBar
                  page={leadPoolPage.page}
                  totalPages={leadPoolPage.totalPages}
                  total={leadPoolPage.total}
                  onPage={(page) => setPage("leadPool", page)}
                />
              </section>
              <section className="flex min-h-[280px] flex-col rounded-3xl border border-white/8 bg-navy-800/35 lg:min-h-0">
                <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                  <p className="text-sm font-semibold text-white">Member referral requests</p>
                  <p className="text-xs text-muted">
                    1. Approve and reserve contacts. 2. Member pays. 3. Member can see the contacts.
                    Click a member to see exactly which contacts they received. Pool: {availableLeads}{" "}
                    available. Hover a status for the full meaning.
                  </p>
                </div>
                <div className="admin-scroll flex-1 px-2">
                  <table className="w-full min-w-[920px] text-left text-sm">
                    <thead className="sticky top-0 bg-navy-800 text-xs uppercase tracking-[0.12em] text-muted">
                      <tr>
                        <th className="px-3 py-2 font-medium">Request</th>
                        <th className="px-3 py-2 font-medium">Member</th>
                        <th className="px-3 py-2 font-medium">Qty / cost</th>
                        <th className="px-3 py-2 font-medium">Status</th>
                        <th className="px-3 py-2 font-medium">Contacts</th>
                        <th className="px-3 py-2 font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {leadRequestPage.rows.map((request) => (
                        <tr key={request.id} className="border-t border-white/8">
                          <td className="px-3 py-2.5 text-white">{request.id}</td>
                          <td className="px-3 py-2.5">
                            <HoverTip text="Click to see this member and the contacts shared with them.">
                              <button
                                type="button"
                                title="Click to see this member and the contacts shared with them"
                                className="text-left text-gold-400 underline decoration-gold-500/40"
                                onClick={() =>
                                  setLeadFocus({ memberId: request.memberId, requestId: request.id })
                                }
                              >
                                {memberLabel(request.memberId)}
                              </button>
                            </HoverTip>
                          </td>
                          <td className="px-3 py-2.5">
                            {request.quantity} · {formatINR(request.totalCost)}
                          </td>
                          <td className="px-3 py-2.5">
                            {(() => {
                              const view = leadRequestStatusView(request);
                              return (
                                <HoverTip text={view.tip}>
                                  <span
                                    title={view.tip}
                                    className={`inline-flex cursor-help rounded-full px-2.5 py-1 text-xs ${view.tone}`}
                                  >
                                    {view.label}
                                  </span>
                                </HoverTip>
                              );
                            })()}
                            {request.paymentRef && (
                              <p className="text-xs text-muted">
                                {request.paymentProvider} · {request.paymentRef}
                              </p>
                            )}
                            {request.adminRemark && (
                              <p className="text-xs text-muted">Note: {request.adminRemark}</p>
                            )}
                          </td>
                          <td className="px-3 py-2.5">
                            <button
                              type="button"
                              title={
                                request.assignedLeadIds.length
                                  ? "See the contacts attached to this request"
                                  : "No contacts are attached to this request yet"
                              }
                              className="text-xs text-silver underline"
                              onClick={() =>
                                setLeadFocus({ memberId: request.memberId, requestId: request.id })
                              }
                            >
                              {request.assignedLeadIds.length
                                ? contactCountLabel(request.assignedLeadIds.length)
                                : "None yet"}
                            </button>
                          </td>
                          <td className="px-3 py-2.5">
                            <div className="flex flex-wrap gap-2">
                              {(request.status === "submitted" || requestNeedsContacts(request)) && (
                                <button
                                  type="button"
                                  disabled={availableLeads < request.quantity}
                                  title={
                                    availableLeads < request.quantity
                                      ? `Add ${request.quantity - availableLeads} more contacts to the lead pool first`
                                      : undefined
                                  }
                                  className="btn-gold !px-3 !py-1.5 text-xs disabled:opacity-40"
                                  onClick={() =>
                                    adminAction("/api/admin/lead-requests", "PATCH", {
                                      id: request.id,
                                      action: "approve",
                                    })
                                  }
                                >
                                  {requestNeedsContacts(request) ? "Share contacts now" : "Approve"}
                                </button>
                              )}
                              {request.status === "approved" && (
                                <button
                                  type="button"
                                  className="rounded-full border border-white/10 px-2.5 py-1 text-xs"
                                  onClick={() =>
                                    setConfirmDelete({
                                      title: "Record offline payment",
                                      detail: `Only if ${memberLabel(request.memberId)} paid ${formatINR(request.totalCost)} by bank or cash. This unlocks the contacts for them.`,
                                      confirmLabel: "Mark paid",
                                      onConfirm: () => {
                                        adminAction("/api/admin/lead-requests", "PATCH", {
                                          id: request.id,
                                          action: "paid",
                                        });
                                      },
                                    })
                                  }
                                >
                                  Mark paid
                                </button>
                              )}
                              {(request.status === "submitted" || request.status === "approved") && (
                                <button
                                  type="button"
                                  className="rounded-full border border-red-400/20 px-2.5 py-1 text-xs text-red-300"
                                  onClick={() =>
                                    setConfirmDelete({
                                      title: "Reject request",
                                      detail: `${request.id} · ${memberLabel(request.memberId)}. Reserved contacts go back to the pool and the member is notified.`,
                                      confirmLabel: "Reject",
                                      onConfirm: () => {
                                        adminAction("/api/admin/lead-requests", "PATCH", {
                                          id: request.id,
                                          action: "reject",
                                        });
                                      },
                                    })
                                  }
                                >
                                  Reject
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <PaginationBar
                  page={leadRequestPage.page}
                  totalPages={leadRequestPage.totalPages}
                  total={leadRequestPage.total}
                  onPage={(page) => setPage("leadRequests", page)}
                />
              </section>
            </div>
          )}

          {tab === "partner" && (
            <div className="grid min-h-0 flex-1 gap-4 lg:grid-rows-2">
              <section className="flex min-h-[220px] flex-col rounded-3xl border border-white/8 bg-navy-800/35 lg:min-h-0">
                <div className="px-4 py-3 text-sm font-semibold text-white">Partner preview</div>
                <div className="admin-scroll flex-1 px-2">
                  <table className="w-full min-w-[640px] text-left text-sm">
                    <thead className="sticky top-0 bg-navy-800 text-xs uppercase tracking-[0.12em] text-muted">
                      <tr>
                        <th className="px-3 py-2 font-medium">Field</th>
                        <th className="px-3 py-2 font-medium">Value</th>
                        <th className="px-3 py-2 font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {partnerPage.rows.map(([key, label]) => (
                        <tr key={key} className="border-t border-white/8">
                          <td className="px-3 py-2.5 text-white">{label}</td>
                          <td className="px-3 py-2.5">
                            {key === "enabled"
                              ? draft.partnerPreview.enabled
                                ? "Yes"
                                : "No"
                              : String(draft.partnerPreview[key])}
                          </td>
                          <td className="px-3 py-2.5">
                            <ActionButtons
                              onEdit={() => setPartnerEditor(key)}
                              onDelete={() =>
                                setConfirmDelete({
                                  title: "Reset partner field",
                                  detail: label,
                                  onConfirm: () =>
                                    setDraft({
                                      ...draft,
                                      partnerPreview: {
                                        ...draft.partnerPreview,
                                        [key]: defaultStore.partnerPreview[key],
                                      },
                                    }),
                                })
                              }
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <PaginationBar
                  page={partnerPage.page}
                  totalPages={partnerPage.totalPages}
                  total={partnerPage.total}
                  onPage={(page) => setPage("partner", page)}
                />
              </section>
              <section className="flex min-h-[220px] flex-col rounded-3xl border border-white/8 bg-navy-800/35 lg:min-h-0">
                <div className="flex items-center justify-between px-4 py-3">
                  <p className="text-sm font-semibold text-white">Preview referrals</p>
                  <button
                    type="button"
                    className="btn-outline !px-3 !py-2 text-sm"
                    onClick={() =>
                      setReferralEditorRow({
                        id: `R-${Date.now().toString().slice(-4)}`,
                        name: "New referral",
                        date: new Date().toLocaleDateString("en-IN"),
                        qualified: false,
                      })
                    }
                  >
                    <Plus size={15} />
                    Add referral
                  </button>
                </div>
                <div className="admin-scroll flex-1 px-2">
                  <table className="w-full min-w-[640px] text-left text-sm">
                    <thead className="sticky top-0 bg-navy-800 text-xs uppercase tracking-[0.12em] text-muted">
                      <tr>
                        <th className="px-3 py-2 font-medium">ID</th>
                        <th className="px-3 py-2 font-medium">Name</th>
                        <th className="px-3 py-2 font-medium">Date</th>
                        <th className="px-3 py-2 font-medium">Status</th>
                        <th className="px-3 py-2 font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {partnerReferralPage.rows.map((referral) => (
                        <tr key={referral.id} className="border-t border-white/8">
                          <td className="px-3 py-2.5 text-white">{referral.id}</td>
                          <td className="px-3 py-2.5">{referral.name}</td>
                          <td className="px-3 py-2.5">{referral.date}</td>
                          <td className="px-3 py-2.5">
                            {referral.qualified ? "Qualified" : "Pending"}
                          </td>
                          <td className="px-3 py-2.5">
                            <ActionButtons
                              onEdit={() => setReferralEditorRow(referral)}
                              onDelete={() =>
                                setConfirmDelete({
                                  title: "Delete referral",
                                  detail: referral.id,
                                  onConfirm: () =>
                                    setDraft({
                                      ...draft,
                                      partnerPreview: {
                                        ...draft.partnerPreview,
                                        referrals: draft.partnerPreview.referrals.filter(
                                          (entry) => entry.id !== referral.id,
                                        ),
                                      },
                                    }),
                                })
                              }
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <PaginationBar
                  page={partnerReferralPage.page}
                  totalPages={partnerReferralPage.totalPages}
                  total={partnerReferralPage.total}
                  onPage={(page) => setPage("partnerReferrals", page)}
                />
              </section>
            </div>
          )}
        </div>
      </div>

      {productEditor && (
        <EditorModal title={draft.products.some((item) => item.id === productEditor.id) ? "Edit product" : "Add product"} onClose={() => setProductEditor(null)}>
          <ProductImagesField
            key={productEditor.id}
            images={productEditor.images}
            busy={imageUploading}
            onBusyChange={setImageUploading}
            onChange={(update) =>
              // An upload can finish after the editor was closed or switched.
              setProductEditor((current) =>
                current?.id === productEditor.id
                  ? { ...current, images: update(current.images) }
                  : current,
              )
            }
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Name" value={productEditor.name} onChange={(value) => setProductEditor({ ...productEditor, name: value, slug: slugify(value) || productEditor.slug })} />
            <Field label="Category" value={productEditor.category} onChange={(value) => setProductEditor({ ...productEditor, category: value })} />
            <Field label="Price" type="number" value={String(productEditor.price)} onChange={(value) => setProductEditor({ ...productEditor, price: Number(value) })} />
            <Field label="MRP" type="number" value={String(productEditor.mrp)} onChange={(value) => setProductEditor({ ...productEditor, mrp: Number(value) })} />
            <Field label="Stock" type="number" value={String(productEditor.stock)} onChange={(value) => setProductEditor({ ...productEditor, stock: Number(value) })} />
            <Field label="Badge" value={productEditor.badge || ""} onChange={(value) => setProductEditor({ ...productEditor, badge: value })} />
            <Field label="Delivery" value={productEditor.delivery} onChange={(value) => setProductEditor({ ...productEditor, delivery: value })} />
            <Field label="Warranty" value={productEditor.warranty} onChange={(value) => setProductEditor({ ...productEditor, warranty: value })} />
          </div>
          <Field label="Short description" value={productEditor.short} onChange={(value) => setProductEditor({ ...productEditor, short: value })} />
          <label className="mt-3 block text-sm">
            <span className="text-muted">Description</span>
            <textarea
              value={productEditor.description}
              onChange={(event) => setProductEditor({ ...productEditor, description: event.target.value })}
              className="admin-input mt-1 min-h-20"
            />
          </label>
          <label className="mt-3 block text-sm">
            <span className="text-muted">Specs (one per line)</span>
            <textarea
              value={productEditor.specs.join("\n")}
              onChange={(event) =>
                setProductEditor({
                  ...productEditor,
                  specs: event.target.value
                    .split("\n")
                    .map((entry) => entry.trim())
                    .filter(Boolean),
                })
              }
              className="admin-input mt-1 min-h-20"
            />
          </label>
          <label className="mt-3 flex items-center gap-2 text-sm text-muted">
            <input
              type="checkbox"
              checked={productEditor.active}
              onChange={(event) => setProductEditor({ ...productEditor, active: event.target.checked })}
            />
            Active on shop
          </label>
          <label className="mt-3 flex items-center gap-2 text-sm text-muted">
            <input
              type="checkbox"
              checked={productEditor.featured}
              onChange={(event) =>
                setProductEditor({ ...productEditor, featured: event.target.checked })
              }
            />
            Featured on homepage
          </label>
          <ModalActions
            busy={imageUploading}
            onCancel={() => setProductEditor(null)}
            onSave={() => {
              const exists = draft.products.some((item) => item.id === productEditor.id);
              setDraft({
                ...draft,
                products: exists
                  ? draft.products.map((item) => (item.id === productEditor.id ? productEditor : item))
                  : [productEditor, ...draft.products],
              });
              setProductEditor(null);
            }}
          />
        </EditorModal>
      )}

      {orderEditor && (
        <EditorModal title="Edit order" onClose={() => setOrderEditor(null)}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Customer" value={orderEditor.customerName} onChange={(value) => setOrderEditor({ ...orderEditor, customerName: value })} />
            <Field label="Email" value={orderEditor.customerEmail} onChange={(value) => setOrderEditor({ ...orderEditor, customerEmail: value })} />
            <Field label="Phone" value={orderEditor.customerPhone || ""} onChange={(value) => setOrderEditor({ ...orderEditor, customerPhone: value })} />
            <Field label="Total" type="number" value={String(orderEditor.total)} onChange={(value) => setOrderEditor({ ...orderEditor, total: Number(value) })} />
          </div>
          <div className="mt-3">
            <Field label="Delivery address" value={orderEditor.address || ""} onChange={(value) => setOrderEditor({ ...orderEditor, address: value })} />
          </div>
          <div className="mt-3 rounded-2xl border border-white/10 p-3 text-sm">
            <p className="text-muted">
              Placed {new Date(orderEditor.createdAt).toLocaleString("en-IN")} ·{" "}
              {orderEditor.paymentProvider}
              {orderEditor.paymentRef ? ` · ${orderEditor.paymentRef}` : ""}
            </p>
            {orderEditor.items.map((item) => (
              <p key={item.productId} className="mt-1 flex justify-between gap-3">
                <span>{item.name} × {item.qty}</span>
                <span>{formatINR(item.price * item.qty)}</span>
              </p>
            ))}
            <p className="mt-1 flex justify-between gap-3 text-muted">
              <span>Shipping</span>
              <span>{formatINR(orderEditor.shipping)}</span>
            </p>
          </div>
          <label className="mt-3 block text-sm">
            <span className="text-muted">Status</span>
            <select
              value={orderEditor.status}
              onChange={(event) =>
                setOrderEditor({ ...orderEditor, status: event.target.value as Order["status"] })
              }
              className="admin-input mt-1"
            >
              {orderStatuses.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </label>
          <ModalActions
            onCancel={() => setOrderEditor(null)}
            onSave={() => {
              const exists = draft.orders.some((item) => item.id === orderEditor.id);
              setDraft({
                ...draft,
                orders: exists
                  ? draft.orders.map((item) => (item.id === orderEditor.id ? orderEditor : item))
                  : [orderEditor, ...draft.orders],
              });
              setOrderEditor(null);
            }}
          />
        </EditorModal>
      )}

      {shippingEditor && (
        <EditorModal title="Shipping rule" onClose={() => setShippingEditor(null)}>
          <Field label="Label" value={shippingEditor.label} onChange={(value) => setShippingEditor({ ...shippingEditor, label: value })} />
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <Field label="Fee" type="number" value={String(shippingEditor.fee)} onChange={(value) => setShippingEditor({ ...shippingEditor, fee: Number(value) })} />
            <Field label="Free above" type="number" value={String(shippingEditor.freeAbove ?? 0)} onChange={(value) => setShippingEditor({ ...shippingEditor, freeAbove: Number(value) })} />
          </div>
          <div className="mt-3">
            <Field label="ETA" value={shippingEditor.eta} onChange={(value) => setShippingEditor({ ...shippingEditor, eta: value })} />
          </div>
          <ModalActions
            onCancel={() => setShippingEditor(null)}
            onSave={() => {
              const exists = draft.shipping.some((item) => item.id === shippingEditor.id);
              setDraft({
                ...draft,
                shipping: exists
                  ? draft.shipping.map((item) => (item.id === shippingEditor.id ? shippingEditor : item))
                  : [...draft.shipping, shippingEditor],
              });
              setShippingEditor(null);
            }}
          />
        </EditorModal>
      )}

      {levelEditor && (
        <EditorModal title={`Edit level ${levelEditor.level}`} onClose={() => setLevelEditor(null)}>
          <Field label="People count" value={levelEditor.people} onChange={(value) => setLevelEditor({ ...levelEditor, people: value })} />
          <div className="mt-3">
            <Field label="Public label" value={levelEditor.label} onChange={(value) => setLevelEditor({ ...levelEditor, label: value })} />
          </div>
          <ModalActions
            onCancel={() => setLevelEditor(null)}
            onSave={() => {
              setDraft({
                ...draft,
                referral: {
                  ...draft.referral,
                  levels: draft.referral.levels.map((item) =>
                    item.level === levelEditor.level ? levelEditor : item,
                  ),
                },
              });
              setLevelEditor(null);
            }}
          />
        </EditorModal>
      )}

      {brandEditor && (
        <EditorModal title="Edit brand field" onClose={() => setBrandEditor(null)}>
          <Field
            label={brandFields.find(([key]) => key === brandEditor)?.[1] || "Value"}
            value={draft.brand[brandEditor]}
            onChange={(value) =>
              setDraft({ ...draft, brand: { ...draft.brand, [brandEditor]: value } })
            }
          />
          <ModalActions onCancel={() => setBrandEditor(null)} onSave={() => setBrandEditor(null)} />
        </EditorModal>
      )}

      {paymentEditor && (
        <EditorModal title="Edit payment setting" onClose={() => setPaymentEditor(null)}>
          {paymentEditor === "provider" ? (
            <label className="block text-sm">
              <span className="text-muted">Payment gateway</span>
              <select
                value={draft.payment.provider}
                onChange={(event) =>
                  setDraft({
                    ...draft,
                    payment: {
                      ...draft.payment,
                      provider: event.target.value as StoreConfig["payment"]["provider"],
                    },
                  })
                }
                className="admin-input mt-1"
              >
                <option value="mock">Demo / mock</option>
                <option value="razorpay">Razorpay</option>
                <option value="stripe">Stripe</option>
              </select>
            </label>
          ) : paymentEditor === "testMode" ? (
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={draft.payment.testMode}
                onChange={(event) =>
                  setDraft({
                    ...draft,
                    payment: { ...draft.payment, testMode: event.target.checked },
                  })
                }
              />
              Test mode
            </label>
          ) : (
            <Field
              label="Checkout label"
              value={draft.payment.displayName}
              onChange={(value) =>
                setDraft({ ...draft, payment: { ...draft.payment, displayName: value } })
              }
            />
          )}
          <ModalActions onCancel={() => setPaymentEditor(null)} onSave={() => setPaymentEditor(null)} />
        </EditorModal>
      )}

      {referralEditor && (
        <EditorModal title="Edit referral setting" onClose={() => setReferralEditor(null)}>
          {referralEditor === "level1Cap" ||
          referralEditor === "rewardAmount" ||
          referralEditor === "leadCost" ? (
            <Field
              label={
                referralEditor === "level1Cap"
                  ? "Unlock after referrals"
                  : referralEditor === "rewardAmount"
                    ? "Reward amount"
                    : "Cost per shared referral"
              }
              type="number"
              value={String(draft.referral[referralEditor])}
              onChange={(value) =>
                setDraft({
                  ...draft,
                  referral: { ...draft.referral, [referralEditor]: Number(value) },
                })
              }
            />
          ) : referralEditor === "enabled" ||
            referralEditor === "sequentialUnlock" ||
            referralEditor === "rewardsEnabled" ||
            referralEditor === "withdrawalsEnabled" ||
            referralEditor === "leadRequestsEnabled" ? (
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={Boolean(draft.referral[referralEditor])}
                onChange={(event) =>
                  setDraft({
                    ...draft,
                    referral: { ...draft.referral, [referralEditor]: event.target.checked },
                  })
                }
              />
              Enabled
            </label>
          ) : (
            <Field
              label="Value"
              value={String(draft.referral[referralEditor])}
              onChange={(value) =>
                setDraft({
                  ...draft,
                  referral: { ...draft.referral, [referralEditor]: value },
                })
              }
            />
          )}
          <ModalActions onCancel={() => setReferralEditor(null)} onSave={() => setReferralEditor(null)} />
        </EditorModal>
      )}

      {contentEditor && (
        <EditorModal title="Edit website field" onClose={() => setContentEditor(null)}>
          <Field
            label={contentFields.find(([key]) => key === contentEditor)?.[1] || "Value"}
            value={String(draft.content[contentEditor])}
            onChange={(value) =>
              setDraft({
                ...draft,
                content: { ...draft.content, [contentEditor]: value },
              })
            }
          />
          <ModalActions onCancel={() => setContentEditor(null)} onSave={() => setContentEditor(null)} />
        </EditorModal>
      )}

      {stepEditor && (
        <EditorModal title="Home step" onClose={() => setStepEditor(null)}>
          <Field
            label="Title"
            value={stepEditor.title}
            onChange={(value) => setStepEditor({ ...stepEditor, title: value })}
          />
          <div className="mt-3">
            <Field
              label="Text"
              value={stepEditor.text}
              onChange={(value) => setStepEditor({ ...stepEditor, text: value })}
            />
          </div>
          <label className="mt-3 block text-sm">
            <span className="text-muted">Icon</span>
            <select
              value={stepEditor.icon}
              onChange={(event) =>
                setStepEditor({
                  ...stepEditor,
                  icon: event.target.value as HomeStep["icon"],
                })
              }
              className="admin-input mt-1"
            >
              <option value="shop">Shop</option>
              <option value="refer">Refer</option>
              <option value="earn">Earn</option>
              <option value="grow">Grow</option>
            </select>
          </label>
          <ModalActions
            onCancel={() => setStepEditor(null)}
            onSave={() => {
              const exists = draft.content.homeSteps.some((item) => item.id === stepEditor.id);
              setDraft({
                ...draft,
                content: {
                  ...draft.content,
                  homeSteps: exists
                    ? draft.content.homeSteps.map((item) =>
                        item.id === stepEditor.id ? stepEditor : item,
                      )
                    : [...draft.content.homeSteps, stepEditor],
                },
              });
              setStepEditor(null);
            }}
          />
        </EditorModal>
      )}

      {principleEditor && (
        <EditorModal title="Referral principle" onClose={() => setPrincipleEditor(null)}>
          <Field
            label="Principle"
            value={principleEditor.value}
            onChange={(value) => setPrincipleEditor({ ...principleEditor, value })}
          />
          <ModalActions
            onCancel={() => setPrincipleEditor(null)}
            onSave={() => {
              const principles = [...draft.referral.principles];
              if (principleEditor.index >= principles.length) {
                principles.push(principleEditor.value);
              } else {
                principles[principleEditor.index] = principleEditor.value;
              }
              setDraft({
                ...draft,
                referral: { ...draft.referral, principles },
              });
              setPrincipleEditor(null);
            }}
          />
        </EditorModal>
      )}

      {partnerEditor && (
        <EditorModal title="Edit partner field" onClose={() => setPartnerEditor(null)}>
          {partnerEditor === "enabled" ? (
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={draft.partnerPreview.enabled}
                onChange={(event) =>
                  setDraft({
                    ...draft,
                    partnerPreview: {
                      ...draft.partnerPreview,
                      enabled: event.target.checked,
                    },
                  })
                }
              />
              Show partner preview
            </label>
          ) : (
            <Field
              label={partnerFields.find(([key]) => key === partnerEditor)?.[1] || "Value"}
              type={partnerEditor === "level1Progress" ? "number" : "text"}
              value={String(draft.partnerPreview[partnerEditor])}
              onChange={(value) =>
                setDraft({
                  ...draft,
                  partnerPreview: {
                    ...draft.partnerPreview,
                    [partnerEditor]:
                      partnerEditor === "level1Progress" ? Number(value) : value,
                  },
                })
              }
            />
          )}
          <ModalActions onCancel={() => setPartnerEditor(null)} onSave={() => setPartnerEditor(null)} />
        </EditorModal>
      )}

      {referralEditorRow && (
        <EditorModal title="Preview referral" onClose={() => setReferralEditorRow(null)}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field
              label="ID"
              value={referralEditorRow.id}
              onChange={(value) => setReferralEditorRow({ ...referralEditorRow, id: value })}
            />
            <Field
              label="Name"
              value={referralEditorRow.name}
              onChange={(value) => setReferralEditorRow({ ...referralEditorRow, name: value })}
            />
            <Field
              label="Date"
              value={referralEditorRow.date}
              onChange={(value) => setReferralEditorRow({ ...referralEditorRow, date: value })}
            />
          </div>
          <label className="mt-3 flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={referralEditorRow.qualified}
              onChange={(event) =>
                setReferralEditorRow({
                  ...referralEditorRow,
                  qualified: event.target.checked,
                })
              }
            />
            Qualified
          </label>
          <ModalActions
            onCancel={() => setReferralEditorRow(null)}
            onSave={() => {
              const exists = draft.partnerPreview.referrals.some(
                (item) => item.id === referralEditorRow.id,
              );
              setDraft({
                ...draft,
                partnerPreview: {
                  ...draft.partnerPreview,
                  referrals: exists
                    ? draft.partnerPreview.referrals.map((item) =>
                        item.id === referralEditorRow.id ? referralEditorRow : item,
                      )
                    : [...draft.partnerPreview.referrals, referralEditorRow],
                },
              });
              setReferralEditorRow(null);
            }}
          />
        </EditorModal>
      )}

      {authEditor && (
        <EditorModal title="Edit mobile OTP setting" onClose={() => setAuthEditor(null)}>
          {authEditor === "otpProvider" ? (
            <label className="block text-sm">
              <span className="text-muted">SMS provider</span>
              <select
                value={draft.auth.otpProvider}
                onChange={(event) =>
                  setDraft({
                    ...draft,
                    auth: {
                      ...draft.auth,
                      otpProvider: event.target.value as StoreConfig["auth"]["otpProvider"],
                    },
                  })
                }
                className="admin-input mt-1"
              >
                <option value="none">None</option>
                <option value="msg91">MSG91</option>
                <option value="twilio">Twilio</option>
              </select>
            </label>
          ) : (
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={draft.auth[authEditor]}
                onChange={(event) =>
                  setDraft({
                    ...draft,
                    auth: { ...draft.auth, [authEditor]: event.target.checked },
                  })
                }
              />
              {authEditor === "otpSignupEnabled"
                ? "Require mobile OTP on signup"
                : "Allow mobile OTP sign-in"}
            </label>
          )}
          <p className="mt-3 text-xs text-muted">
            Leave these off until the SMS package is purchased. Registration stays free
            with name, age, gender, location and mobile number.
          </p>
          <ModalActions onCancel={() => setAuthEditor(null)} onSave={() => setAuthEditor(null)} />
        </EditorModal>
      )}

      {memberEditor && (
        <EditorModal title="Edit member" onClose={() => setMemberEditor(null)}>
          <div className="space-y-3">
            <Field
              label="Full name"
              value={memberEditor.name}
              onChange={(value) => setMemberEditor({ ...memberEditor, name: value })}
            />
            <Field
              label="Mobile number"
              value={memberEditor.phone}
              onChange={(value) => setMemberEditor({ ...memberEditor, phone: value })}
            />
            <Field
              label="Age"
              value={String(memberEditor.age || "")}
              onChange={(value) =>
                setMemberEditor({ ...memberEditor, age: Number(value) || 0 })
              }
            />
            <label className="block text-sm">
              <span className="text-muted">Gender</span>
              <select
                value={memberEditor.gender}
                onChange={(event) =>
                  setMemberEditor({
                    ...memberEditor,
                    gender: event.target.value as MemberGender,
                  })
                }
                className="admin-input mt-1"
              >
                <option value="">Select</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </label>
            <Field
              label="Location"
              value={memberEditor.location}
              onChange={(value) => setMemberEditor({ ...memberEditor, location: value })}
            />
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={memberEditor.partnerOptIn}
                onChange={(event) =>
                  setMemberEditor({ ...memberEditor, partnerOptIn: event.target.checked })
                }
              />
              Partner opt-in
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={memberEditor.active}
                onChange={(event) =>
                  setMemberEditor({ ...memberEditor, active: event.target.checked })
                }
              />
              Active
            </label>
          </div>
          <ModalActions
            onCancel={() => setMemberEditor(null)}
            onSave={async () => {
              await fetch("/api/admin/members", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  id: memberEditor.id,
                  name: memberEditor.name,
                  phone: memberEditor.phone,
                  age: memberEditor.age,
                  gender: memberEditor.gender,
                  location: memberEditor.location,
                  partnerOptIn: memberEditor.partnerOptIn,
                  active: memberEditor.active,
                }),
              });
              setMemberEditor(null);
              await reloadAdminStore();
            }}
          />
        </EditorModal>
      )}

      {payoutEditor && (
        <EditorModal title="Review reward payment" onClose={() => setPayoutEditor(null)}>
          <div className="space-y-3">
            <p className="text-sm text-muted">
              {payoutEditor.id} · {memberLabel(payoutEditor.memberId)} ·{" "}
              {formatINR(payoutEditor.amount)}
            </p>
            {error && <p className="text-sm text-red-300">{error}</p>}
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Bank name" value={payoutEditor.bankName} onChange={(value) => setPayoutEditor({ ...payoutEditor, bankName: value })} />
              <Field label="Account number" value={payoutEditor.accountNumber} onChange={(value) => setPayoutEditor({ ...payoutEditor, accountNumber: value })} />
              <Field label="IFSC" value={payoutEditor.ifsc} onChange={(value) => setPayoutEditor({ ...payoutEditor, ifsc: value })} />
              <Field label="Payment reference (UTR / UPI)" value={payoutEditor.paymentRef || ""} onChange={(value) => setPayoutEditor({ ...payoutEditor, paymentRef: value })} />
            </div>
            <Field
              label="Admin remark"
              value={payoutEditor.adminRemark || ""}
              onChange={(value) => setPayoutEditor({ ...payoutEditor, adminRemark: value })}
            />
            <label className="block text-sm">
              <span className="text-muted">Status</span>
              <select
                value={payoutEditor.status}
                onChange={(event) =>
                  setPayoutEditor({
                    ...payoutEditor,
                    status: event.target.value as PayoutRequest["status"],
                  })
                }
                className="admin-input mt-1"
              >
                {["submitted", "approved", "rejected", "paid"].map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <ModalActions
            onCancel={() => setPayoutEditor(null)}
            onSave={async () => {
              const saved = await adminAction("/api/admin/payouts", "PATCH", {
                id: payoutEditor.id,
                status: payoutEditor.status,
                adminRemark: payoutEditor.adminRemark,
                paymentRef: payoutEditor.paymentRef,
                bankName: payoutEditor.bankName,
                accountNumber: payoutEditor.accountNumber,
                ifsc: payoutEditor.ifsc,
              });
              if (saved) setPayoutEditor(null);
            }}
          />
        </EditorModal>
      )}

      {leadEditor && (
        <EditorModal title={leadEditor.id ? "Edit lead" : "Add lead"} onClose={() => setLeadEditor(null)}>
          <div className="space-y-3">
            <Field
              label="Name"
              value={leadEditor.name}
              onChange={(value) => setLeadEditor({ ...leadEditor, name: value })}
            />
            <Field
              label="Phone"
              value={leadEditor.phone}
              onChange={(value) => setLeadEditor({ ...leadEditor, phone: value })}
            />
            <Field
              label="Email"
              value={leadEditor.email || ""}
              onChange={(value) => setLeadEditor({ ...leadEditor, email: value })}
            />
            <Field
              label="Package interest"
              value={leadEditor.packageInterest}
              onChange={(value) => setLeadEditor({ ...leadEditor, packageInterest: value })}
            />
            <Field
              label="Notes"
              value={leadEditor.notes || ""}
              onChange={(value) => setLeadEditor({ ...leadEditor, notes: value })}
            />
          </div>
          <ModalActions
            onCancel={() => setLeadEditor(null)}
            onSave={async () => {
              const response = await fetch("/api/admin/leads", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(leadEditor),
              });
              const data = await response.json();
              if (!response.ok) {
                setError(data.error || "Could not save lead");
                return;
              }
              setLeadEditor(null);
              await reloadAdminStore();
            }}
          />
        </EditorModal>
      )}

      {leadFocus && draft && (
        <EditorModal
          title="Contacts shared with this member"
          onClose={() => setLeadFocus(null)}
        >
          {(() => {
            const member = draft.members.find((entry) => entry.id === leadFocus.memberId);
            const requests = draft.leadRequests.filter(
              (entry) => entry.memberId === leadFocus.memberId,
            );
            const shown = leadFocus.requestId
              ? requests.filter((entry) => entry.id === leadFocus.requestId)
              : requests;
            return (
              <div className="space-y-4 text-sm">
                <div>
                  <p className="text-white">{member ? `${member.name} · ${member.referralCode}` : leadFocus.memberId}</p>
                  <p className="text-muted">{member?.phone || "No mobile"} · {member?.email}</p>
                </div>
                {shown.length === 0 && (
                  <p className="text-muted">This member has not requested referral contacts.</p>
                )}
                {shown.map((request) => {
                  const view = leadRequestStatusView(request);
                  const contacts = request.assignedLeadIds
                    .map((id) => draft.leadPool.find((lead) => lead.id === id))
                    .filter((lead): lead is LeadRecord => Boolean(lead));
                  const visible = contactsAreVisible(request);
                  return (
                    <div key={request.id} className="rounded-2xl border border-white/8 p-3">
                      <p className="text-white">{request.id}</p>
                      <HoverTip text={view.tip}>
                        <span
                          title={view.tip}
                          className={`inline-flex cursor-help rounded-full px-2.5 py-1 text-xs ${view.tone}`}
                        >
                          {view.label}
                        </span>
                      </HoverTip>
                      <p className="mt-2 text-xs text-muted">
                        {contactCountLabel(request.quantity)} · {formatINR(request.totalCost)}
                        {request.paidAt
                          ? ` · paid ${new Date(request.paidAt).toLocaleString("en-IN")}`
                          : ""}
                      </p>
                      {request.paymentRef && (
                        <p className="text-xs text-muted">
                          Payment: {request.paymentProvider} · {request.paymentRef}
                        </p>
                      )}
                      <p className="mt-2 text-xs text-muted">
                        {visible
                          ? "The member can see these contacts on the Partner page."
                          : request.status === "approved"
                            ? "These contacts are reserved. The member cannot see them until payment."
                            : "No contacts are attached yet."}
                      </p>
                      <div className="mt-2 space-y-2">
                        {contacts.length === 0 && (
                          <p className="text-muted">No contact details on this request.</p>
                        )}
                        {contacts.map((lead) => (
                          <div key={lead.id} className="rounded-xl bg-navy-950/50 px-3 py-2">
                            <p className="text-white">{lead.name}</p>
                            <p className="text-muted">
                              {lead.phone}
                              {lead.email ? ` · ${lead.email}` : ""} · {lead.packageInterest}
                            </p>
                            {lead.notes && <p className="text-xs text-silver/80">{lead.notes}</p>}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
                {leadFocus.requestId && requests.length > 1 && (
                  <button
                    type="button"
                    className="text-xs text-gold-400 underline"
                    onClick={() => setLeadFocus({ memberId: leadFocus.memberId })}
                  >
                    Show all requests for this member
                  </button>
                )}
              </div>
            );
          })()}
        </EditorModal>
      )}

      {confirmDelete && (
        <EditorModal title={confirmDelete.title} onClose={() => setConfirmDelete(null)}>
          <p className="text-sm text-muted">{confirmDelete.detail}</p>
          <div className="mt-5 flex justify-end gap-2">
            <button type="button" className="btn-outline !px-4 !py-2 text-sm" onClick={() => setConfirmDelete(null)}>
              Cancel
            </button>
            <button
              type="button"
              className="rounded-full bg-red-500 px-4 py-2 text-sm text-white"
              onClick={() => {
                confirmDelete.onConfirm();
                setConfirmDelete(null);
              }}
            >
              {confirmDelete.confirmLabel || "Delete"}
            </button>
          </div>
        </EditorModal>
      )}
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
}) {
  return (
    <label className="block text-sm">
      <span className="text-muted">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="admin-input mt-1"
      />
    </label>
  );
}

function EditorModal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="admin-scroll max-h-[90dvh] w-full max-w-xl rounded-3xl border border-white/10 bg-navy-900 p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="font-display text-2xl text-white">{title}</h2>
          <button type="button" onClick={onClose} className="rounded-full border border-white/10 p-2" aria-label="Close">
            <X size={16} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function ModalActions({
  onCancel,
  onSave,
  busy = false,
}: {
  onCancel: () => void;
  onSave: () => void;
  busy?: boolean;
}) {
  return (
    <div className="mt-5 flex justify-end gap-2">
      <button type="button" className="btn-outline !px-4 !py-2 text-sm" onClick={onCancel}>
        Cancel
      </button>
      <button type="button" className="btn-gold !px-4 !py-2 text-sm disabled:opacity-50" disabled={busy} onClick={onSave}>
        Apply
      </button>
    </div>
  );
}
