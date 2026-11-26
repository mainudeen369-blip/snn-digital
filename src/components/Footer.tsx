import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-10 border-t border-white/8 bg-navy-950/70">
      <div className="container-x grid gap-8 px-5 py-12 md:grid-cols-3 md:px-8">
        <div>
          <p className="font-display text-2xl gold-text">SNN DIGITAL</p>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
            Premium retail e-commerce with an integrated Referral Earning
            Program. Demo experience — API & database to follow after client
            confirmation.
          </p>
        </div>
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-gold-400">
            Explore
          </p>
          <div className="mt-3 flex flex-col gap-2 text-sm text-silver/80">
            <Link href="/shop">Shop</Link>
            <Link href="/referral">Referral Earning Program</Link>
            <Link href="/partner">Partner dashboard</Link>
            <Link href="/admin">Admin</Link>
          </div>
        </div>
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-gold-400">
            Note
          </p>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            Public charts show people counts only — no earning amounts. Reward
            activation stays disabled until legal sign-off.
          </p>
        </div>
      </div>
      <div className="border-t border-white/5 px-5 py-4 text-center text-xs text-muted">
        © {new Date().getFullYear()} SNN Digital · Demo build
      </div>
    </footer>
  );
}
