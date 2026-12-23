"use client";

import { useEffect, useMemo, useState } from "react";
import { Copy, Link2, Lock, Wallet } from "lucide-react";
import { FadeUp } from "@/components/Motion";
import { useStore } from "@/context/StoreContext";
import { peopleCount } from "@/lib/store/schema";

type LevelStatus = "locked" | "in_progress" | "pending_verification" | "completed";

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
  const preview = config.partnerPreview;
  const [copied, setCopied] = useState(false);
  const [showWithdraw, setShowWithdraw] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [origin, setOrigin] = useState("");

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const qualifiedCount = preview.referrals.filter((entry) => entry.qualified).length;
  const level1Progress = Math.max(preview.level1Progress, qualifiedCount);
  const level1Target = config.referral.level1Cap;
  const level1Complete = level1Progress >= level1Target;

  const levels = useMemo(() => {
    return config.referral.levels.map((level, index) => {
      const target = level.level === 1 ? level1Target : peopleCount(level.people);
      const previousComplete = index === 0 || (config.referral.sequentialUnlock ? level1Complete : true);
      let status: LevelStatus = "locked";
      let progress = 0;
      if (level.level === 1) {
        status = level1Complete ? "completed" : "in_progress";
        progress = Math.min(level1Progress, level1Target);
      } else if (!config.referral.sequentialUnlock || previousComplete) {
        status = "locked";
        progress = 0;
      }
      return {
        ...level,
        target,
        progress,
        status,
        peopleCount: level.people,
      };
    });
  }, [config.referral.levels, config.referral.sequentialUnlock, level1Complete, level1Progress, level1Target]);

  const referralLink = origin
    ? `${origin}/login?ref=${encodeURIComponent(preview.referralCode)}`
    : `/login?ref=${encodeURIComponent(preview.referralCode)}`;
  const canWithdraw = config.referral.withdrawalsEnabled && level1Complete;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(referralLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  if (!preview.enabled) {
    return (
      <div className="section-pad pt-10">
        <div className="container-x">
          <h1 className="font-display text-5xl text-silver">{config.content.partnerEyebrow}</h1>
          <p className="mt-4 text-muted">{config.content.partnerDisabled}</p>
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
            <h1 className="mt-2 font-display text-5xl text-silver">{preview.partnerId}</h1>
            <p className="mt-2 text-muted">
              {preview.displayName} · {config.referral.programName}. {config.content.partnerPreviewNote}
            </p>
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
                Level 1: {Math.min(level1Progress, level1Target)} of {level1Target} qualified
                direct referrals completed.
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
                  {!config.referral.withdrawalsEnabled
                    ? "Disabled"
                    : canWithdraw
                      ? "Level Completed"
                      : "Not yet available"}
                </p>
                <p className="mt-2 text-sm text-muted">
                  {!config.referral.withdrawalsEnabled
                    ? "Withdrawals stay off until Admin enables them after policy approval."
                    : canWithdraw
                      ? "Request Withdrawal is available after Level 1 verification."
                      : `Hidden until Level 1 has ${level1Target} qualified referrals verified.`}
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
              const pct = Math.min(100, Math.round((level.progress / Math.max(level.target, 1)) * 100));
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
                    <p className="mt-3 font-display text-3xl text-white">{level.peopleCount}</p>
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
                {preview.referrals.map((referral) => (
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

        {showWithdraw && canWithdraw && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
            <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-gold-500/30 bg-navy-900 p-6 shadow-2xl">
              {submitted ? (
                <div className="space-y-4 text-center">
                  <p className="font-display text-4xl gold-text">Request submitted</p>
                  <p className="text-sm text-muted">
                    Status: Submitted. Admin review is required before any payout.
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
                  <h3 className="font-display text-3xl text-silver">Withdrawal request</h3>
                  <p className="mt-2 text-sm text-muted">
                    This form records a request only. It does not transfer funds.
                  </p>
                  <form
                    className="mt-5 space-y-3"
                    onSubmit={(e) => {
                      e.preventDefault();
                      setSubmitted(true);
                    }}
                  >
                    {[
                      ["Partner ID", preview.partnerId, true],
                      ["Full name", preview.displayName, false],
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
