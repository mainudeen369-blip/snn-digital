"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Copy, Link2, Lock, Wallet } from "lucide-react";
import { FadeUp } from "@/components/Motion";
import { useStore } from "@/context/StoreContext";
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
  leadRequests: {
    id: string;
    quantity: number;
    unitCost: number;
    totalCost: number;
    status: string;
    createdAt: string;
  }[];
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
      `Referral request submitted for ${formatINR(data.leadRequest.totalCost)}. Admin will share leads after payment confirmation.`,
    );
    await loadDashboard();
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

        <div className="grid gap-4 lg:grid-cols-3">
          <FadeUp className="lg:col-span-2">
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
              If you cannot find referrals, request leads from Admin. Each shared referral
              costs {formatINR(dashboard.leadCost)}.
            </p>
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
            <h2 className="font-display text-3xl text-silver">Lead requests</h2>
            <div className="mt-4 space-y-2 text-sm">
              {dashboard.leadRequests.length === 0 && <p className="text-muted">No lead requests yet.</p>}
              {dashboard.leadRequests.map((request) => (
                <p key={request.id} className="text-silver/90">
                  {request.id} · {request.quantity} × {formatINR(request.unitCost)} ={" "}
                  {formatINR(request.totalCost)} · {request.status}
                </p>
              ))}
            </div>
          </div>
          <div className="rounded-[2rem] border border-white/8 bg-navy-800/35 p-6">
            <h2 className="font-display text-3xl text-silver">Shared referrals</h2>
            <div className="mt-4 space-y-3 text-sm">
              {dashboard.assignedLeads.length === 0 && (
                <p className="text-muted">Admin-shared referral contacts appear here after fulfilment.</p>
              )}
              {dashboard.assignedLeads.map((lead) => (
                <div key={lead.id} className="rounded-2xl border border-white/8 px-4 py-3">
                  <p className="font-medium text-white">{lead.name}</p>
                  <p className="text-muted">
                    {lead.phone}
                    {lead.email ? ` · ${lead.email}` : ""} · {lead.packageInterest}
                  </p>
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
                Admin shares prospect contacts from the lead pool. Cost is{" "}
                {formatINR(dashboard.leadCost)} per referral.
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
