"use client";

import { useMemo, useState } from "react";
import {
  Copy,
  Link2,
  Lock,
  Wallet,
} from "lucide-react";
import { FadeUp } from "@/components/Motion";
import {
  partnerLevelsDemo,
  partnerReferralsDemo,
  type ReferralLevel,
} from "@/lib/data";

const statusStyles: Record<ReferralLevel["status"], string> = {
  locked: "bg-white/5 text-muted",
  in_progress: "bg-emerald-500/15 text-emerald-400",
  pending_verification: "bg-gold-500/15 text-gold-400",
  completed: "bg-emerald-500/25 text-emerald-300",
};

const statusLabel: Record<ReferralLevel["status"], string> = {
  locked: "Locked",
  in_progress: "In Progress",
  pending_verification: "Pending Verification",
  completed: "Completed",
};

export default function PartnerPage() {
  const [simulateComplete, setSimulateComplete] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showWithdraw, setShowWithdraw] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const levels = useMemo(() => {
    if (!simulateComplete) return partnerLevelsDemo;
    return partnerLevelsDemo.map((l) =>
      l.level === 1
        ? { ...l, status: "completed" as const, progress: 10 }
        : l.level === 2
          ? { ...l, status: "in_progress" as const }
          : l,
    );
  }, [simulateComplete]);

  const level1 = levels[0];
  const canWithdraw = level1.status === "completed";
  const referralLink = "https://snndigital.demo/r/SNN-P-1042";

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(referralLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="section-pad pt-10">
      <div className="container-x space-y-8">
        <FadeUp>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-400">
                Partner dashboard
              </p>
              <h1 className="mt-2 font-display text-5xl text-silver">SNN-P-1042</h1>
              <p className="mt-2 text-muted">Demo partner · Referral Earning Program</p>
            </div>
            <label className="flex cursor-pointer items-center gap-3 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm">
              <input
                type="checkbox"
                checked={simulateComplete}
                onChange={(e) => {
                  setSimulateComplete(e.target.checked);
                  setShowWithdraw(false);
                  setSubmitted(false);
                }}
                className="accent-emerald-500"
              />
              Simulate Level 1 complete
            </label>
          </div>
        </FadeUp>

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
                Level 1: {level1.progress} of {level1.target} qualified direct
                referrals completed.
              </p>
            </div>
          </FadeUp>

          <FadeUp delay={0.08}>
            <div className="flex h-full flex-col justify-between rounded-[2rem] border border-white/8 bg-navy-800/45 p-6">
              <div>
                <p className="text-xs uppercase tracking-[0.16em] text-gold-400">
                  Withdrawal
                </p>
                <p className="mt-3 font-display text-3xl text-white">
                  {canWithdraw ? "Level Completed" : "Not yet available"}
                </p>
                <p className="mt-2 text-sm text-muted">
                  {canWithdraw
                    ? "Request Withdrawal is enabled for demo after Level 1 verification."
                    : "Hidden until Level 1 has 10 qualified referrals verified."}
                </p>
              </div>
              <button
                type="button"
                disabled={!canWithdraw}
                onClick={() => setShowWithdraw(true)}
                className={`mt-6 inline-flex items-center justify-center gap-2 rounded-full px-4 py-3 text-sm font-semibold transition ${
                  canWithdraw
                    ? "btn-emerald !mt-6"
                    : "cursor-not-allowed border border-white/10 bg-white/5 text-muted"
                }`}
              >
                {canWithdraw ? <Wallet size={16} /> : <Lock size={16} />}
                Request Withdrawal
              </button>
            </div>
          </FadeUp>
        </div>

        <div>
          <h2 className="font-display text-3xl text-silver">Six-level progress</h2>
          <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {levels.map((level, i) => {
              const pct = Math.min(100, Math.round((level.progress / level.target) * 100));
              return (
                <FadeUp key={level.level} delay={i * 0.05}>
                  <div className="rounded-2xl border border-white/8 bg-navy-800/40 p-5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs uppercase tracking-[0.16em] text-gold-400">
                        Level {level.level}
                      </p>
                      <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusStyles[level.status]}`}
                      >
                        {statusLabel[level.status]}
                      </span>
                    </div>
                    <p className="mt-3 font-display text-3xl text-white">
                      {level.peopleCount}
                    </p>
                    <p className="mt-1 text-sm text-muted">{level.label}</p>
                    <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-gold-500 transition-all duration-700"
                        style={{
                          width: `${level.status === "locked" ? 0 : pct || 4}%`,
                        }}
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
                {partnerReferralsDemo.map((r) => (
                  <tr key={r.id} className="border-t border-white/8">
                    <td className="py-3 text-silver/90">{r.id}</td>
                    <td className="py-3">{r.name}</td>
                    <td className="py-3 text-muted">{r.date}</td>
                    <td className="py-3">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs ${
                          r.qualified
                            ? "bg-emerald-500/15 text-emerald-400"
                            : "bg-white/5 text-muted"
                        }`}
                      >
                        {r.qualified ? "Qualified" : "Pending"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {showWithdraw && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
            <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-gold-500/30 bg-navy-900 p-6 shadow-2xl">
              {submitted ? (
                <div className="space-y-4 text-center">
                  <p className="font-display text-4xl gold-text">Request submitted</p>
                  <p className="text-sm text-muted">
                    Request ID <span className="text-white">WD-DEMO-8842</span> ·
                    Status: Submitted. Admin review required before payout.
                  </p>
                  <button
                    type="button"
                    className="btn-outline"
                    onClick={() => {
                      setShowWithdraw(false);
                      setSubmitted(false);
                    }}
                  >
                    Close
                  </button>
                </div>
              ) : (
                <>
                  <h3 className="font-display text-3xl text-silver">
                    Withdrawal request
                  </h3>
                  <p className="mt-2 text-sm text-muted">
                    Demo form — does not transfer funds. Bank details would be
                    encrypted in production.
                  </p>
                  <form
                    className="mt-5 space-y-3"
                    onSubmit={(e) => {
                      e.preventDefault();
                      setSubmitted(true);
                    }}
                  >
                    {[
                      ["Partner ID", "SNN-P-1042", true],
                      ["Full name", "Demo Partner", false],
                      ["Mobile", "+91 98XXX XXX21", false],
                      ["Email", "partner@demo.snn", false],
                      ["Completed level", "Level 1", true],
                      ["Bank name", "", false],
                      ["Account number", "", false],
                      ["IFSC", "", false],
                    ].map(([label, value, readOnly]) => (
                      <label key={String(label)} className="block text-sm">
                        <span className="text-muted">{label}</span>
                        <input
                          required={!readOnly}
                          readOnly={Boolean(readOnly)}
                          defaultValue={String(value)}
                          className="mt-1 w-full rounded-xl border border-white/10 bg-navy-950/70 px-3 py-2.5 outline-none focus:border-gold-500/50"
                        />
                      </label>
                    ))}
                    <label className="flex items-start gap-2 text-xs text-muted">
                      <input type="checkbox" required className="mt-0.5 accent-emerald-500" />
                      I confirm the details are accurate and understand this is a
                      request, not an automatic transfer.
                    </label>
                    <div className="flex gap-2 pt-2">
                      <button type="submit" className="btn-emerald flex-1">
                        Submit request
                      </button>
                      <button
                        type="button"
                        className="btn-outline flex-1"
                        onClick={() => setShowWithdraw(false)}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
