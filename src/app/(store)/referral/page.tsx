"use client";

import Link from "next/link";
import { CheckCircle2, Info } from "lucide-react";
import { ReferralChart } from "@/components/ReferralChart";
import { FadeUp } from "@/components/Motion";
import { useStore } from "@/context/StoreContext";

export default function ReferralPage() {
  const { config } = useStore();
  const rules = [
    `Customer-facing name: ${config.referral.programName}.`,
    `Level 1 capped at ${config.referral.level1Cap} direct referrals per partner.`,
    config.referral.sequentialUnlock
      ? "Levels unlock only in sequence after verification."
      : "Level unlock rules are managed from Admin.",
    ...config.referral.principles,
  ];

  if (!config.referral.enabled) {
    return (
      <div className="section-pad pt-10">
        <div className="container-x">
          <h1 className="font-display text-5xl text-silver">{config.referral.programName}</h1>
          <p className="mt-4 text-muted">{config.referral.hiddenMessage}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="section-pad pt-10">
      <div className="container-x space-y-10">
        <FadeUp>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-400">
            {config.referral.programName}
          </p>
          <h1 className="mt-2 max-w-3xl font-display text-5xl text-silver md:text-6xl">
            {config.referral.headline}
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-muted">{config.referral.intro}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/partner" className="btn-emerald">
              Open partner dashboard
            </Link>
            <Link href="/login" className="btn-outline">
              Register / Login
            </Link>
          </div>
        </FadeUp>

        <ReferralChart />

        <div className="grid gap-6 lg:grid-cols-2">
          <FadeUp>
            <div className="h-full rounded-[2rem] border border-white/8 bg-navy-800/40 p-7">
              <p className="text-xs uppercase tracking-[0.16em] text-gold-400">
                Program principles
              </p>
              <ul className="mt-5 space-y-3">
                {rules.map((rule) => (
                  <li key={rule} className="flex gap-3 text-sm leading-relaxed text-silver/85">
                    <CheckCircle2 className="mt-0.5 shrink-0 text-emerald-400" size={18} />
                    {rule}
                  </li>
                ))}
              </ul>
            </div>
          </FadeUp>
          <FadeUp delay={0.08}>
            <div className="h-full rounded-[2rem] border border-gold-500/25 bg-gold-500/5 p-7">
              <div className="flex items-start gap-3">
                <Info className="mt-1 shrink-0 text-gold-400" size={20} />
                <div>
                  <p className="font-display text-3xl text-silver">
                    {config.referral.importantTitle}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-muted">
                    {config.referral.importantBody}
                  </p>
                </div>
              </div>
            </div>
          </FadeUp>
        </div>
      </div>
    </div>
  );
}
