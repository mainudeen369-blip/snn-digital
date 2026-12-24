"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { FadeUp } from "@/components/Motion";
import { useStore } from "@/context/StoreContext";
import { getOrCreateUdid } from "@/lib/device-id";
import { formatINR, type MemberGender } from "@/lib/store/schema";

type CustomerOrder = {
  id: string;
  createdAt: string;
  items: string;
  total: number;
  status: string;
};

type Member = {
  id: string;
  name: string;
  email: string;
  phone: string;
  age: number;
  gender: MemberGender;
  location: string;
  referralCode: string;
  phoneVerified: boolean;
};

const genderLabel: Record<string, string> = {
  male: "Male",
  female: "Female",
  other: "Other",
};

function LoginInner() {
  const { config } = useStore();
  const searchParams = useSearchParams();
  const refFromLink = (searchParams.get("ref") || "").trim().toUpperCase();
  const [mode, setMode] = useState<"login" | "register" | "dashboard">(
    refFromLink ? "register" : "login",
  );
  const [partnerOptIn, setPartnerOptIn] = useState(true);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState<MemberGender>("");
  const [location, setLocation] = useState("");
  const [password, setPassword] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [referralCode, setReferralCode] = useState(refFromLink);
  const [member, setMember] = useState<Member | null>(null);
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const otpSignup = Boolean(config.auth?.otpSignupEnabled);
  const otpLogin = Boolean(config.auth?.otpLoginEnabled);

  useEffect(() => {
    getOrCreateUdid();
  }, []);

  useEffect(() => {
    if (refFromLink) {
      setReferralCode(refFromLink);
      setMode("register");
    }
  }, [refFromLink]);

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((response) => response.json())
      .then((data) => {
        if (data.authenticated && data.member) {
          setMember(data.member);
          setEmail(data.member.email);
          setMode("dashboard");
          window.dispatchEvent(new Event("snn-auth"));
        }
      })
      .catch(() => undefined);
  }, []);

  async function loadOrders(nextEmail: string) {
    const response = await fetch("/api/orders/lookup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: nextEmail }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not load orders");
    setOrders(data.orders || []);
  }

  useEffect(() => {
    if (mode === "dashboard" && member?.email) {
      loadOrders(member.email).catch(() => setOrders([]));
    }
  }, [mode, member?.email]);

  async function submitAuth(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const udid = getOrCreateUdid();
      if (mode === "register" && otpSignup) {
        const otpResponse = await fetch("/api/auth/otp/send", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ phone, purpose: "signup" }),
        });
        const otpData = await otpResponse.json();
        throw new Error(
          otpData.error ||
            "Enter the OTP sent to your mobile number to finish signup.",
        );
      }
      const response = await fetch(mode === "register" ? "/api/auth/register" : "/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          mode === "register"
            ? {
                name,
                email,
                phone,
                age,
                gender,
                location,
                password,
                referralCode,
                partnerOptIn,
                udid,
                source: refFromLink ? "link" : "code",
              }
            : { identifier, password, udid },
        ),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not continue");
      setMember(data.member);
      setMode("dashboard");
      window.dispatchEvent(new Event("snn-auth"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not continue");
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setMember(null);
    setOrders([]);
    setPassword("");
    setMode("login");
    window.dispatchEvent(new Event("snn-auth"));
  }

  if (mode === "dashboard" && member) {
    return (
      <div className="section-pad pt-10">
        <div className="container-x max-w-3xl space-y-6">
          <FadeUp>
            <p className="text-xs uppercase tracking-[0.16em] text-gold-400">
              Customer dashboard
            </p>
            <h1 className="mt-2 font-display text-5xl text-silver">Welcome, {member.name}</h1>
            <p className="mt-2 text-muted">
              Your referral code is {member.referralCode}. Share it or open the partner
              dashboard to track referrals, rewards and lead requests.
            </p>
            <div className="mt-4 grid gap-2 text-sm text-silver/85 sm:grid-cols-2">
              <p>Mobile: {member.phone || "—"}</p>
              <p>Age: {member.age || "—"}</p>
              <p>Gender: {genderLabel[member.gender] || "—"}</p>
              <p>Location: {member.location || "—"}</p>
              <p>Email: {member.email}</p>
              <p>Mobile OTP: {member.phoneVerified ? "Verified" : "Pending until SMS package"}</p>
            </div>
          </FadeUp>

          <div className="rounded-3xl border border-white/8 bg-navy-800/40 p-6">
            <h2 className="font-display text-3xl text-white">Recent orders</h2>
            <div className="mt-4 space-y-3">
              {orders.length === 0 && (
                <p className="text-sm text-muted">No orders found for this email yet.</p>
              )}
              {orders.map((order) => (
                <div
                  key={order.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/8 px-4 py-3"
                >
                  <div>
                    <p className="font-medium text-white">{order.id}</p>
                    <p className="text-sm text-muted">
                      {order.items} · {new Date(order.createdAt).toLocaleDateString("en-IN")}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">{formatINR(order.total)}</p>
                    <p className="text-xs text-emerald-400">{order.status}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link href="/partner" className="btn-emerald">
              Partner dashboard
            </Link>
            <Link href="/shop" className="btn-outline">
              Continue shopping
            </Link>
            <button type="button" className="btn-outline" onClick={logout}>
              Logout
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="section-pad pt-10">
      <div className="container-x max-w-lg">
        <FadeUp>
          <div className="rounded-[2rem] glass gold-border p-7">
            <div className="mb-6 flex gap-2">
              <button
                type="button"
                onClick={() => setMode("login")}
                className={`flex-1 rounded-full py-2.5 text-sm ${
                  mode === "login" ? "bg-gold-500 text-navy-950" : "bg-white/5"
                }`}
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => setMode("register")}
                className={`flex-1 rounded-full py-2.5 text-sm ${
                  mode === "register" ? "bg-gold-500 text-navy-950" : "bg-white/5"
                }`}
              >
                Register
              </button>
            </div>

            <h1 className="font-display text-4xl text-silver">
              {mode === "login" ? config.content.loginTitle : config.content.registerTitle}
            </h1>
            <p className="mt-2 text-sm text-muted">{config.content.loginNote}</p>
            {refFromLink && (
              <p className="mt-3 rounded-2xl border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-300">
                Referral link applied: {refFromLink}
              </p>
            )}

            <form className="mt-6 space-y-3" onSubmit={submitAuth}>
              {mode === "register" && (
                <>
                  <label className="block text-sm">
                    <span className="text-muted">Full name</span>
                    <input
                      required
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      className="mt-1 w-full rounded-xl border border-white/10 bg-navy-950/70 px-3 py-2.5 outline-none focus:border-gold-500/50"
                    />
                  </label>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="block text-sm">
                      <span className="text-muted">Age</span>
                      <input
                        required
                        type="number"
                        min={18}
                        max={120}
                        value={age}
                        onChange={(event) => setAge(event.target.value)}
                        className="mt-1 w-full rounded-xl border border-white/10 bg-navy-950/70 px-3 py-2.5 outline-none focus:border-gold-500/50"
                      />
                    </label>
                    <label className="block text-sm">
                      <span className="text-muted">Gender</span>
                      <select
                        required
                        value={gender}
                        onChange={(event) => setGender(event.target.value as MemberGender)}
                        className="mt-1 w-full rounded-xl border border-white/10 bg-navy-950/70 px-3 py-2.5 outline-none focus:border-gold-500/50"
                      >
                        <option value="">Select</option>
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                        <option value="other">Other</option>
                      </select>
                    </label>
                  </div>
                  <label className="block text-sm">
                    <span className="text-muted">Location</span>
                    <input
                      required
                      value={location}
                      onChange={(event) => setLocation(event.target.value)}
                      placeholder="City or area"
                      className="mt-1 w-full rounded-xl border border-white/10 bg-navy-950/70 px-3 py-2.5 outline-none focus:border-gold-500/50"
                    />
                  </label>
                  <label className="block text-sm">
                    <span className="text-muted">Mobile number</span>
                    <input
                      required
                      inputMode="numeric"
                      value={phone}
                      onChange={(event) => setPhone(event.target.value)}
                      placeholder="10-digit mobile"
                      className="mt-1 w-full rounded-xl border border-white/10 bg-navy-950/70 px-3 py-2.5 outline-none focus:border-gold-500/50"
                    />
                  </label>
                  <label className="block text-sm">
                    <span className="text-muted">Email</span>
                    <input
                      required
                      type="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      className="mt-1 w-full rounded-xl border border-white/10 bg-navy-950/70 px-3 py-2.5 outline-none focus:border-gold-500/50"
                    />
                  </label>
                </>
              )}
              {mode === "login" && (
                <label className="block text-sm">
                  <span className="text-muted">Mobile number or email</span>
                  <input
                    required
                    value={identifier}
                    onChange={(event) => setIdentifier(event.target.value)}
                    className="mt-1 w-full rounded-xl border border-white/10 bg-navy-950/70 px-3 py-2.5 outline-none focus:border-gold-500/50"
                  />
                </label>
              )}
              <label className="block text-sm">
                <span className="text-muted">Password</span>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-navy-950/70 px-3 py-2.5 outline-none focus:border-gold-500/50"
                />
              </label>
              {mode === "register" && (
                <label className="block text-sm">
                  <span className="text-muted">Referral code (optional)</span>
                  <input
                    value={referralCode}
                    onChange={(event) => setReferralCode(event.target.value.toUpperCase())}
                    className="mt-1 w-full rounded-xl border border-white/10 bg-navy-950/70 px-3 py-2.5 outline-none focus:border-gold-500/50"
                  />
                </label>
              )}

              {mode === "register" && config.referral.enabled && (
                <label className="flex items-start gap-2 text-xs text-muted">
                  <input
                    type="checkbox"
                    checked={partnerOptIn}
                    onChange={(e) => setPartnerOptIn(e.target.checked)}
                    className="mt-0.5 accent-emerald-500"
                  />
                  Opt in to the {config.referral.programName} so you can share your own
                  referral code and track progress.
                </label>
              )}

              <p className="text-xs text-muted">
                {otpSignup || otpLogin
                  ? "Mobile OTP is switched on in Admin. Finish SMS package setup before using OTP verification or OTP sign-in."
                  : "Registration is free. Mobile OTP verification and OTP sign-in stay off until the SMS package is purchased and switched on in Admin."}
              </p>

              {error && <p className="text-sm text-red-300">{error}</p>}
              <button type="submit" disabled={busy} className="btn-gold w-full">
                {busy ? "Please wait..." : mode === "login" ? "Login" : "Create account"}
              </button>
            </form>
          </div>
        </FadeUp>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="section-pad pt-10">
          <div className="container-x text-muted">Loading account...</div>
        </div>
      }
    >
      <LoginInner />
    </Suspense>
  );
}
