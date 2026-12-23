"use client";

import { useStore } from "@/context/StoreContext";
import { FadeUp } from "@/components/Motion";
import { peopleCount } from "@/lib/store/schema";

export function ReferralChart() {
  const { config } = useStore();
  const levels = config.referral.levels;
  const networkTotal = `${levels
    .reduce((sum, level) => sum + peopleCount(level.people), 0)
    .toLocaleString("en-IN")} people`;

  return (
    <div className="relative overflow-hidden rounded-[2rem] glass gold-border p-6 md:p-10">
      <div className="absolute inset-0 grid-fade opacity-40" />
      <div className="relative">
        <div className="mb-8 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-400">
            {config.referral.chartEyebrow}
          </p>
          <h3 className="mt-2 font-display text-3xl text-silver md:text-4xl">
            {config.referral.chartTitle}
          </h3>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            {config.referral.disclaimer}
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {levels.map((level, i) => (
            <FadeUp key={level.level} delay={i * 0.06}>
              <div className="relative overflow-hidden rounded-2xl border border-white/8 bg-navy-950/50 p-5">
                <div className="absolute -right-6 -top-6 h-20 w-20 rounded-full bg-emerald-500/10 blur-xl" />
                <p className="text-xs uppercase tracking-[0.18em] text-gold-400">
                  Level {level.level}
                </p>
                <p className="mt-3 font-display text-4xl text-white">{level.people}</p>
                <p className="mt-2 text-sm text-muted">{level.label}</p>
              </div>
            </FadeUp>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold-500/25 bg-gold-500/5 px-5 py-4">
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-gold-400">Network total</p>
            <p className="font-display text-3xl text-silver">{networkTotal}</p>
          </div>
          <p className="max-w-sm text-sm text-muted">
            Level 1 capped at {config.referral.level1Cap} direct referrals.
            {config.referral.sequentialUnlock
              ? " Later levels unlock only after the previous level is verified complete."
              : " Level unlock rules are managed from Admin."}
          </p>
        </div>
      </div>
    </div>
  );
}
