"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BadgeCheck,
  Lock,
  Share2,
  ShoppingBag,
  Sparkles,
  Users,
} from "lucide-react";
import { HomeVideo } from "@/components/HomeVideo";
import { ProductCard } from "@/components/ProductCard";
import { ReferralChart } from "@/components/ReferralChart";
import { FadeUp, ScaleIn } from "@/components/Motion";
import { useStore } from "@/context/StoreContext";
import type { HomeStep } from "@/lib/store/schema";

const stepIcons: Record<HomeStep["icon"], typeof ShoppingBag> = {
  shop: ShoppingBag,
  refer: Share2,
  earn: Users,
  grow: Sparkles,
};

export default function HomePage() {
  const { config, activeProducts } = useStore();
  const featuredMarked = activeProducts.filter((product) => product.featured);
  const featured = (featuredMarked.length ? featuredMarked : activeProducts).slice(0, 3);

  return (
    <>
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 grid-fade" />
        <div className="absolute -left-24 top-24 h-72 w-72 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="absolute -right-16 top-10 h-80 w-80 rounded-full bg-gold-500/10 blur-3xl" />

        <div className="container-x relative grid min-h-[88vh] items-center gap-10 px-5 py-12 md:grid-cols-2 md:px-8 md:py-16">
          <div>
            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-emerald-400"
            >
              <BadgeCheck size={14} />{" "}
              {config.referral.enabled
                ? config.referral.programName
                : config.content.homeBadgeFallback}
            </motion.p>

            <motion.h1
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, delay: 0.08 }}
              className="mt-5 font-display text-5xl leading-[0.95] tracking-tight md:text-7xl"
            >
              <span className="gold-text">{config.brand.heroHeadline}</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.18 }}
              className="mt-5 max-w-md text-lg text-silver/85 md:text-xl"
            >
              {config.brand.heroSubline}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.28 }}
              className="mt-8 flex flex-wrap gap-3"
            >
              <Link href="/shop" className="btn-gold">
                Shop now <ArrowRight size={16} />
              </Link>
              {config.referral.enabled && (
                <Link href="/referral" className="btn-outline">
                  Explore referrals
                </Link>
              )}
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.9, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
            className={`relative mx-auto flex w-full items-center justify-center ${
              config.content.homeVideoUrl ? "max-w-xl" : "max-w-md"
            }`}
          >
            {config.content.homeVideoUrl ? (
              <div className="aspect-video w-full overflow-hidden rounded-[1.75rem] gold-border shadow-[0_0_80px_rgba(201,162,39,0.25)]">
                <HomeVideo url={config.content.homeVideoUrl} title={`${config.brand.name} video`} />
              </div>
            ) : (
              <>
                <div className="orbit-ring" />
                <div className="absolute inset-[8%] rounded-full border border-gold-500/25" />
                <div className="float-y relative aspect-square w-[82%] overflow-hidden rounded-full gold-border shadow-[0_0_80px_rgba(201,162,39,0.25)]">
                  <Image
                    src={config.brand.logoUrl || "/snn-logo.jpeg"}
                    alt={`${config.brand.name} brand`}
                    fill
                    className="object-cover"
                    sizes="(max-width:768px) 80vw, 420px"
                    priority
                  />
                </div>
                <div className="absolute -bottom-2 left-1/2 h-1 w-40 -translate-x-1/2 shimmer-line rounded-full" />
              </>
            )}
          </motion.div>
        </div>
      </section>

      <section className="section-pad">
        <div className="container-x">
          <FadeUp>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-400">
              {config.content.homeHowEyebrow}
            </p>
            <h2 className="mt-2 font-display text-4xl text-silver md:text-5xl">
              {config.content.homeHowTitle}
            </h2>
          </FadeUp>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {config.content.homeSteps.map((step, i) => {
              const Icon = stepIcons[step.icon] || ShoppingBag;
              return (
                <FadeUp key={step.id} delay={i * 0.08}>
                  <div className="h-full rounded-3xl border border-white/8 bg-navy-800/40 p-6">
                    <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
                      <Icon size={22} />
                    </div>
                    <h3 className="mt-5 font-display text-2xl text-white">{step.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted">{step.text}</p>
                  </div>
                </FadeUp>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section-pad pt-0">
        <div className="container-x">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <FadeUp>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-400">
                {config.content.homeFeaturedEyebrow}
              </p>
              <h2 className="mt-2 font-display text-4xl text-silver md:text-5xl">
                {config.content.homeFeaturedTitle}
              </h2>
            </FadeUp>
            <FadeUp delay={0.1}>
              <Link href="/shop" className="btn-outline !py-2.5 text-sm">
                {config.content.homeFeaturedCta}
              </Link>
            </FadeUp>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {featured.map((product, i) => (
              <FadeUp key={product.id} delay={i * 0.08}>
                <ProductCard product={product} index={i} />
              </FadeUp>
            ))}
          </div>
        </div>
      </section>

      {config.referral.enabled && (
        <section className="section-pad pt-0">
          <div className="container-x">
            <ScaleIn>
              <ReferralChart />
            </ScaleIn>
            <FadeUp delay={0.1}>
              <div className="mt-8 flex flex-wrap items-center gap-3 rounded-3xl border border-white/8 bg-navy-800/35 p-5 md:p-6">
                <Lock className="text-gold-400" size={20} />
                <p className="flex-1 text-sm text-muted md:text-base">
                  {config.content.homeRewardsNote}
                </p>
                <Link href="/partner" className="btn-emerald !py-2.5 text-sm">
                  {config.content.homePartnerCta}
                </Link>
              </div>
            </FadeUp>
          </div>
        </section>
      )}

      <section className="pb-20">
        <div className="container-x px-5 md:px-8">
          <FadeUp>
            <div className="relative overflow-hidden rounded-[2rem] border border-gold-500/30 bg-gradient-to-br from-navy-800 via-navy-900 to-navy-950 p-8 md:p-12">
              <div className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-gold-500/15 blur-3xl" />
              <div className="relative max-w-xl">
                <h2 className="font-display text-4xl text-silver md:text-5xl">
                  {config.content.homeCtaTitle}
                </h2>
                <p className="mt-3 text-muted">{config.content.homeCtaBody}</p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <Link href="/shop" className="btn-gold">
                    {config.content.homeCtaButton}
                  </Link>
                </div>
              </div>
            </div>
          </FadeUp>
        </div>
      </section>
    </>
  );
}
