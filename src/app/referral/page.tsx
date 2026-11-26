"use client";

import Link from "next/link";
import { CheckCircle2, Info } from "lucide-react";
import { ReferralChart } from "@/components/ReferralChart";
import { FadeUp } from "@/components/Motion";

const rules = [
  "Customer-facing name: Referral Earning Program (not MLM).",
  "Level 1 capped at 10 direct referrals per partner.",
  "Levels unlock only in sequence after verification.",
  "Public chart shows people counts only — never earning amounts.",
  "Withdrawal requests appear only after a level is verified complete.",
  "Rewards stay disabled until legal & compensation policy sign-off.",
];

export default function ReferralPage() {
  return (
    <div className="section-pad pt-10">
      <div className="container-x space-y-10">
        <FadeUp>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-400">
            Referral Earning Program
          </p>
          <h1 className="mt-2 max-w-3xl font-display text-5xl text-silver md:text-6xl">
            Grow with clarity and trust
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-muted">
            Shopping stays a genuine retail experience. Partners who opt in get
            referral tracking, six-level progress, and eligible withdrawal
            requests — with transparent rules.
          </p>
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
                  <p className="font-display text-3xl text-silver">Important</p>
                  <p className="mt-3 text-sm leading-relaxed text-muted">
                    This demo does not promise guaranteed income, salary, fixed
                    returns or passive income. Qualification rules for Levels
                    2–6 must be confirmed in writing before production. Reward
                    activation remains feature-flagged off.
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
