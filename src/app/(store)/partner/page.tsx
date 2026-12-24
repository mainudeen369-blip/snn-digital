"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Bell, Copy, Link2, Lock, Wallet } from "lucide-react";
import { FadeUp } from "@/components/Motion";
import { useStore } from "@/context/StoreContext";
import { payWithRazorpay } from "@/lib/razorpay-client";
import { leadRequestStatusView } from "@/lib/lead-status";
import { formatINR, peopleCount } from "@/lib/store/schema";

type LevelStatus = "locked" | "in_progress" | "pending_verification" | "completed";

type Dashboard = {
  member: {
    id: string;
    name: string;
    referralCode: string;
    phone?: string;
    age?: number;
    gender?: string;
    location?: string;
  };
  programName: string;
  level1Cap: number;
  qualifiedCount: number;
  unlocked: boolean;
  rewardsEnabled: boolean;
  withdrawalsEnabled: boolean;
  rewardAmount: number;
  leadCost: number;
  leadRequestsEnabled: boolean;
  canRequestPayout: boolean;
  needsBankDetails: boolean;
  canRequestLeads: boolean;
  referrals: { id: string; name: string; date: string; qualified: boolean; source: string }[];
  payouts: {
    id: string;
    amount: number;
    status: string;
    createdAt: string;
    adminRemark?: string;
    paymentRef?: string;
  }[];
  hasOpenLeadRequest: boolean;
  paymentProvider: string;
  leadRequests: {
    id: string;
    quantity: number;
    unitCost: number;
    totalCost: number;
    status: string;
    assignedLeadIds: string[];
    adminRemark?: string;
    paymentRef?: string;
    createdAt: string;
  }[];
  notifications: {
    id: string;
    title: string;
    body: string;
    read: boolean;
    createdAt: string;
  }[];
  unreadNotifications: number;
  assignedLeads: {
    id: string;
    name: string;
    phone: string;
    email: string;
    packageInterest: string;
    notes: string;
    status: string;
  }[];
  levels: { level: number; people: string; label: string }[];
  sequentialUnlock: boolean;
};

const statusStyles: Record<LevelStatus, string> = {
  locked: "bg-white/5 text-muted",
  in_progress: "bg-emerald-500/15 text-emerald-400",
  pending_verification: "bg-gold-500/15 text-gold-400",
  completed: "bg-emerald-500/25 text-emerald-300",
};

const statusLabel: Record<LevelStatus, string> = {
  locked: "Locked",
  in_progress: "In Progress",
  pending_verification: "Pending Verification",
  completed: "Completed",
};

export default function PartnerPage() {
  const { config } = useStore();
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showWithdraw, setShowWithdraw] = useState(false);
  const [showLeads, setShowLeads] = useState(false);
  const [leadQty, setLeadQty] = useState(1);
  const [payingId, setPayingId] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [origin, setOrigin] = useState("");
  const [payoutForm, setPayoutForm] = useState({
    fullName: "",
    phone: "",
    bankName: "",
    accountNumber: "",
    ifsc: "",
  });

  async function loadDashboard() {
    const response = await fetch("/api/partner/dashboard", { cache: "no-store" });
    if (response.status === 401) {
      setDashboard(null);
      setAuthChecked(true);
      return;
    }
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not load dashboard");
    setDashboard(data);
    setPayoutForm((current) => ({
      ...current,
      fullName: current.fullName || data.member.name,
    }));
    setAuthChecked(true);
  }

  useEffect(() => {
    setOrigin(window.location.origin);
    loadDashboard().catch((err) => {
      setError(err instanceof Error ? err.message : "Could not load dashboard");
      setAuthChecked(true);
    });
    // Admin decisions show up without reloading the page.
    const timer = setInterval(() => loadDashboard().catch(() => undefined), 30000);
    return () => clearInterval(timer);
  }, []);

  const level1Target = dashboard?.level1Cap || config.referral.level1Cap;
  const level1Progress = dashboard?.qualifiedCount || 0;
  const level1Complete = Boolean(dashboard?.unlocked);

  const levels = useMemo(() => {
    const source = dashboard?.levels || config.referral.levels;
    return source.map((level, index) => {
      const target = level.level === 1 ? level1Target : peopleCount(level.people);
      const previousComplete =
        index === 0 || ((dashboard?.sequentialUnlock ?? config.referral.sequentialUnlock) ? level1Complete : true);
      let status: LevelStatus = "locked";
      let progress = 0;
      if (level.level === 1) {
        status = level1Complete ? "completed" : "in_progress";
        progress = Math.min(level1Progress, level1Target);
      } else if (previousComplete) {
        status = "locked";
        progress = 0;
      }
      return { ...level, target, progress, status, peopleCount: level.people };
    });
  }, [
    config.referral.levels,
    config.referral.sequentialUnlock,
    dashboard,
    level1Complete,
    level1Progress,
    level1Target,
  ]);

  const referralLink = dashboard
    ? origin
      ? `${origin}/login?ref=${encodeURIComponent(dashboard.member.referralCode)}`
      : `/login?ref=${encodeURIComponent(dashboard.member.referralCode)}`
    : "";

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(referralLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  async function submitPayout(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    const response = await fetch("/api/partner/payout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payoutForm),
    });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error || "Could not submit payout");
      return;
    }
    setShowWithdraw(false);
    setMessage("Payout request submitted. Admin approval is required before payment.");
    await loadDashboard();
  }

  async function submitLeadRequest(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    const response = await fetch("/api/partner/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quantity: leadQty }),
    });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error || "Could not request referrals");
      return;
    }
    setShowLeads(false);
    setMessage(
      `Request sent for ${formatINR(data.leadRequest.totalCost)}. You will get a notification here when Admin approves it, then you can pay and view the contacts.`,
    );
    await loadDashboard();
  }

  async function payForLeads(requestId: string, amount: number) {
    setError("");
    setMessage("");
    setPayingId(requestId);
    try {
      const response = await fetch("/api/partner/leads/pay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: requestId }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not start payment");
      if (!data.paid) {
        const result = await payWithRazorpay({
          keyId: data.payment.keyId,
          orderId: data.payment.razorpayOrderId,
          amount: data.payment.amount,
          name: config.brand.name,
          description: `Referral contacts ${requestId}`,
          prefill: { name: dashboard?.member.name, contact: dashboard?.member.phone },
        });
        const confirm = await fetch("/api/partner/leads/pay", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: requestId, ...result }),
        });
        const confirmed = await confirm.json();
        if (!confirm.ok) throw new Error(confirmed.error || "Payment could not be verified");
      }
      setMessage(`Paid ${formatINR(amount)}. Your referral contacts are unlocked below.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Payment failed");
    } finally {
      setPayingId("");
      await loadDashboard();
      window.dispatchEvent(new Event("snn-auth"));
    }
  }

  async function markNotificationsRead() {
    await fetch("/api/partner/notifications", { method: "PATCH" });
    await loadDashboard();
    window.dispatchEvent(new Event("snn-auth"));
  }

  if (!config.partnerPreview.enabled) {
    return (
      <div className="section-pad pt-10">
        <div className="container-x">
          <h1 className="font-display text-5xl text-silver">{config.content.partnerEyebrow}</h1>
          <p className="mt-4 text-muted">{config.content.partnerDisabled}</p>
        </div>
      </div>
    );
  }

  if (!authChecked) {
    return (
      <div className="section-pad pt-10">
        <div className="container-x text-muted">Loading partner dashboard...</div>
      </div>
    );
  }

  if (!dashboard) {
    return (
      <div className="section-pad pt-10">
        <div className="container-x max-w-xl space-y-4">
          <h1 className="font-display text-5xl text-silver">{config.content.partnerEyebrow}</h1>
          <p className="text-muted">
            Sign in to share your referral code, track the {config.referral.level1Cap}{" "}
            referrals needed to unlock a reward, and request leads if you cannot find
            referrals yourself.
          </p>
          <Link href="/login" className="btn-gold inline-flex">
            Login or register
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="section-pad pt-10">
      <div className="container-x space-y-8">
        <FadeUp>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-400">
              {config.content.partnerEyebrow}
            </p>
            <h1 className="mt-2 font-display text-5xl text-silver">{dashboard.member.name}</h1>
            <p className="mt-2 text-muted">
              {dashboard.programName}. Code {dashboard.member.referralCode}.{" "}
              {config.content.partnerPreviewNote}
            </p>
            <p className="mt-2 text-sm text-silver/80">
              {[
                dashboard.member.phone,
                dashboard.member.age ? `${dashboard.member.age} yrs` : "",
                dashboard.member.gender
                  ? dashboard.member.gender.charAt(0).toUpperCase() + dashboard.member.gender.slice(1)
                  : "",
                dashboard.member.location,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
        </FadeUp>

        {message && <p className="rounded-2xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">{message}</p>}
        {error && <p className="text-sm text-red-300">{error}</p>}

        <div id="notifications" className="scroll-mt-28 rounded-[2rem] border border-white/8 bg-navy-800/35 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 font-display text-3xl text-silver">
              <Bell size={22} className="text-gold-400" />
              Notifications
              {dashboard.unreadNotifications > 0 && (
                <span className="rounded-full bg-red-500 px-2 py-0.5 font-sans text-xs font-semibold text-white">
                  {dashboard.unreadNotifications} new
                </span>
              )}
            </h2>
            {dashboard.unreadNotifications > 0 && (
              <button type="button" className="btn-outline !px-3 !py-2 text-sm" onClick={markNotificationsRead}>
                Mark all as read
              </button>
            )}
          </div>
          <div className="mt-4 max-h-72 space-y-2 overflow-y-auto pr-1 text-sm">
            {dashboard.notifications.length === 0 && (
              <p className="text-muted">No notifications yet.</p>
            )}
            {dashboard.notifications.map((note) => (
              <div
                key={note.id}
                className={`rounded-2xl border px-4 py-3 ${
                  note.read ? "border-white/8" : "border-gold-500/40 bg-gold-500/5"
                }`}
              >
                <p className="flex items-center justify-between gap-3 font-medium text-white">
                  {note.title}
                  <span className="shrink-0 text-xs font-normal text-muted">
                    {new Date(note.createdAt).toLocaleString("en-IN", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </span>
                </p>
                <p className="mt-1 whitespace-pre-line text-muted">{note.body}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <FadeUp className="min-w-0 lg:col-span-2">
            <div className="rounded-[2rem] glass gold-border p-6 md:p-7">
              <p className="text-xs uppercase tracking-[0.16em] text-gold-400">
                Your referral link
              </p>
              <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                <div className="flex flex-1 items-center gap-2 rounded-2xl border border-white/10 bg-navy-950/60 px-4 py-3 text-sm text-silver/90">
                  <Link2 size={16} className="text-emerald-400" />
                  <span className="truncate">{referralLink}</span>
                </div>
                <button type="button" onClick={copyLink} className="btn-outline !py-3 text-sm">
                  <Copy size={14} /> {copied ? "Copied" : "Copy"}
                </button>
              </div>
              <p className="mt-3 text-sm text-muted">
                Level 1: {Math.min(level1Progress, level1Target)} of {level1Target} qualified
                referrals. Reward unlocks at {level1Target}.
              </p>
            </div>
          </FadeUp>

          <FadeUp delay={0.08}>
            <div className="flex h-full flex-col justify-between rounded-[2rem] border border-white/8 bg-navy-800/45 p-6">
              <div>
                <p className="text-xs uppercase tracking-[0.16em] text-gold-400">Reward payout</p>
                <p className="mt-3 font-display text-3xl text-white">
                  {!dashboard.rewardsEnabled || !dashboard.withdrawalsEnabled
                    ? "Disabled"
                    : dashboard.unlocked
                      ? "Unlocked"
                      : "Locked"}
                </p>
                <p className="mt-2 text-sm text-muted">
                  {!dashboard.rewardsEnabled || !dashboard.withdrawalsEnabled
                    ? "Admin must enable rewards and withdrawals after policy approval."
                    : dashboard.unlocked
                      ? `Reward amount ${formatINR(dashboard.rewardAmount)}. Payment is processed only after Admin approval.`
                      : `Unlocks after ${level1Target} qualified referrals.`}
                </p>
              </div>
              <button
                type="button"
                disabled={!dashboard.canRequestPayout}
                onClick={() => setShowWithdraw(true)}
                className={`mt-6 inline-flex items-center justify-center gap-2 rounded-full px-4 py-3 text-sm font-semibold transition ${
                  dashboard.canRequestPayout
                    ? "btn-emerald !mt-6"
                    : "cursor-not-allowed border border-white/10 bg-white/5 text-muted"
                }`}
              >
                {dashboard.canRequestPayout ? <Wallet size={16} /> : <Lock size={16} />}
                {dashboard.needsBankDetails ? "Add bank details" : "Request payout"}
              </button>
            </div>
          </FadeUp>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-[2rem] border border-white/8 bg-navy-800/35 p-6">
            <h2 className="font-display text-3xl text-silver">Need referrals?</h2>
            <p className="mt-2 text-sm text-muted">
              If you cannot find referrals, request contacts from Admin. Each contact costs{" "}
              {formatINR(dashboard.leadCost)}. You pay only after Admin approves the request.
            </p>
            {dashboard.hasOpenLeadRequest && (
              <p className="mt-2 text-sm text-gold-400">
                You have a request in progress. See Referral requests below.
              </p>
            )}
            <button
              type="button"
              disabled={!dashboard.canRequestLeads}
              onClick={() => setShowLeads(true)}
              className={`mt-5 ${dashboard.canRequestLeads ? "btn-outline" : "cursor-not-allowed rounded-full border border-white/10 px-4 py-3 text-sm text-muted"}`}
            >
              Request referrals
            </button>
          </div>
          <div className="rounded-[2rem] border border-white/8 bg-navy-800/35 p-6">
            <h2 className="font-display text-3xl text-silver">Your payout requests</h2>
            <div className="mt-4 space-y-2 text-sm">
              {dashboard.payouts.length === 0 && <p className="text-muted">No payout requests yet.</p>}
              {dashboard.payouts.map((payout) => (
                <p key={payout.id} className="text-silver/90">
                  {payout.id} · {formatINR(payout.amount)} · {payout.status}
                  {payout.status === "paid" && payout.paymentRef ? ` · Ref ${payout.paymentRef}` : ""}
                </p>
              ))}
            </div>
          </div>
        </div>

        <div>
          <h2 className="font-display text-3xl text-silver">Six-level progress</h2>
          <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {levels.map((level, i) => {
              const pct = Math.min(100, Math.round((level.progress / Math.max(level.target, 1)) * 100));
              return (
                <FadeUp key={level.level} delay={i * 0.05}>
                  <div className="rounded-2xl border border-white/8 bg-navy-800/40 p-5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs uppercase tracking-[0.16em] text-gold-400">
                        Level {level.level}
                      </p>
                      <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusStyles[level.status]}`}>
                        {statusLabel[level.status]}
                      </span>
                    </div>
                    <p className="mt-3 font-display text-3xl text-white">{level.peopleCount}</p>
                    <p className="mt-1 text-sm text-muted">{level.label}</p>
                    <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-gold-500 transition-all duration-700"
                        style={{ width: `${level.status === "locked" ? 0 : pct || 4}%` }}
                      />
                    </div>
                    <p className="mt-2 text-xs text-muted">
                      {level.status === "locked"
                        ? "Unlocks after previous level is verified"
                        : `${level.progress} / ${level.target}`}
                    </p>
                  </div>
                </FadeUp>
              );
            })}
          </div>
        </div>

        <div className="rounded-[2rem] border border-white/8 bg-navy-800/35 p-6">
          <h2 className="font-display text-3xl text-silver">Level 1 referrals</h2>
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="text-xs uppercase tracking-[0.14em] text-muted">
                <tr>
                  <th className="pb-3 font-medium">ID</th>
                  <th className="pb-3 font-medium">Name</th>
                  <th className="pb-3 font-medium">Date</th>
                  <th className="pb-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {dashboard.referrals.length === 0 && (
                  <tr>
                    <td className="py-3 text-muted" colSpan={4}>
                      No referrals yet. Share your code or request leads from Admin.
                    </td>
                  </tr>
                )}
                {dashboard.referrals.map((referral) => (
                  <tr key={referral.id} className="border-t border-white/8">
                    <td className="py-3 text-silver/90">{referral.id}</td>
                    <td className="py-3">{referral.name}</td>
                    <td className="py-3 text-muted">{referral.date}</td>
                    <td className="py-3">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs ${
                          referral.qualified
                            ? "bg-emerald-500/15 text-emerald-400"
                            : "bg-white/5 text-muted"
                        }`}
                      >
                        {referral.qualified ? "Qualified" : "Pending"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-[2rem] border border-white/8 bg-navy-800/35 p-6">
            <h2 className="font-display text-3xl text-silver">Referral requests</h2>
            <div className="mt-4 space-y-3 text-sm">
              {dashboard.leadRequests.length === 0 && <p className="text-muted">No referral requests yet.</p>}
              {dashboard.leadRequests.map((request) => {
                const status = leadRequestStatusView(request, "member");
                return (
                  <div key={request.id} className="rounded-2xl border border-white/8 px-4 py-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-white">
                        {request.quantity} × {formatINR(request.unitCost)} ={" "}
                        {formatINR(request.totalCost)}
                      </p>
                      <span className="group relative inline-flex cursor-help">
                        <span
                          title={status.tip}
                          className={`rounded-full px-2.5 py-1 text-xs ${status.tone}`}
                        >
                          {status.label}
                        </span>
                        <span
                          role="tooltip"
                          className="pointer-events-none absolute right-0 top-[calc(100%+6px)] z-20 hidden w-64 rounded-xl border border-gold-500/30 bg-navy-950 px-3 py-2 text-left text-xs leading-5 text-silver shadow-[0_12px_40px_rgba(0,0,0,0.45)] group-hover:block"
                        >
                          {status.tip}
                        </span>
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-muted">
                      {request.id} · {new Date(request.createdAt).toLocaleDateString("en-IN")}
                      {request.paymentRef ? ` · Ref ${request.paymentRef}` : ""}
                    </p>
                    {request.adminRemark && (
                      <p className="mt-1 text-xs text-silver/80">Admin note: {request.adminRemark}</p>
                    )}
                    {request.status === "approved" && (
                      <button
                        type="button"
                        disabled={payingId === request.id}
                        onClick={() => payForLeads(request.id, request.totalCost)}
                        className="btn-emerald mt-3 !py-2 text-sm disabled:opacity-60"
                      >
                        <Wallet size={15} />
                        {payingId === request.id
                          ? "Processing..."
                          : `Pay ${formatINR(request.totalCost)} and view contacts`}
                      </button>
                    )}
                    {request.status === "approved" && dashboard.paymentProvider === "mock" && (
                      <p className="mt-2 text-xs text-muted">Demo payment: no money is charged.</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
          <div id="contacts" className="scroll-mt-28 rounded-[2rem] border border-white/8 bg-navy-800/35 p-6">
            <h2 className="font-display text-3xl text-silver">Your referral contacts</h2>
            <div className="mt-4 space-y-3 text-sm">
              {dashboard.assignedLeads.length === 0 && (
                <p className="text-muted">Contacts appear here after you pay for an approved request.</p>
              )}
              {dashboard.assignedLeads.map((lead) => (
                <div key={lead.id} className="rounded-2xl border border-white/8 px-4 py-3">
                  <p className="font-medium text-white">{lead.name}</p>
                  <p className="text-muted">
                    {lead.phone}
                    {lead.email ? ` · ${lead.email}` : ""} · {lead.packageInterest}
                  </p>
                  {lead.notes && <p className="mt-1 text-xs text-silver/80">{lead.notes}</p>}
                </div>
              ))}
            </div>
          </div>
        </div>

        {showWithdraw && dashboard.canRequestPayout && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
            <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-gold-500/30 bg-navy-900 p-6 shadow-2xl">
              <h3 className="font-display text-3xl text-silver">Payout request</h3>
              <p className="mt-2 text-sm text-muted">
                This records a request for {formatINR(dashboard.rewardAmount)}. Admin must
                approve and process payment. Funds are not transferred automatically.
              </p>
              <form className="mt-5 space-y-3" onSubmit={submitPayout}>
                {(
                  [
                    ["fullName", "Full name"],
                    ["phone", "Phone"],
                    ["bankName", "Bank name"],
                    ["accountNumber", "Account number"],
                    ["ifsc", "IFSC"],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="block text-sm">
                    <span className="text-muted">{label}</span>
                    <input
                      required
                      value={payoutForm[key]}
                      onChange={(event) =>
                        setPayoutForm((current) => ({ ...current, [key]: event.target.value }))
                      }
                      className="mt-1 w-full rounded-xl border border-white/10 bg-navy-950/70 px-3 py-2.5 outline-none focus:border-gold-500/50"
                    />
                  </label>
                ))}
                <div className="flex gap-2 pt-2">
                  <button type="submit" className="btn-emerald flex-1">
                    Submit request
                  </button>
                  <button type="button" className="btn-outline flex-1" onClick={() => setShowWithdraw(false)}>
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {showLeads && dashboard.canRequestLeads && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
            <div className="w-full max-w-lg rounded-3xl border border-gold-500/30 bg-navy-900 p-6 shadow-2xl">
              <h3 className="font-display text-3xl text-silver">Request referrals</h3>
              <p className="mt-2 text-sm text-muted">
                Admin reviews your request first. After approval you get a notification, pay{" "}
                {formatINR(dashboard.leadCost)} per contact, and the contacts unlock at once.
              </p>
              <form className="mt-5 space-y-3" onSubmit={submitLeadRequest}>
                <label className="block text-sm">
                  <span className="text-muted">How many referrals?</span>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={leadQty}
                    onChange={(event) => setLeadQty(Number(event.target.value))}
                    className="mt-1 w-full rounded-xl border border-white/10 bg-navy-950/70 px-3 py-2.5 outline-none focus:border-gold-500/50"
                  />
                </label>
                <p className="text-sm text-white">
                  Total: {formatINR(Math.max(leadQty, 1) * dashboard.leadCost)}
                </p>
                <div className="flex gap-2 pt-2">
                  <button type="submit" className="btn-emerald flex-1">
                    Submit request
                  </button>
                  <button type="button" className="btn-outline flex-1" onClick={() => setShowLeads(false)}>
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
