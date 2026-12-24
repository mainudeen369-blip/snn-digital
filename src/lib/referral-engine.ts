import { hashPassword, toPublicMember, verifyPassword } from "@/lib/member-auth";
import { isValidIndianMobile, normalizeIndianMobile, phonesMatch } from "@/lib/phone";
import { contactSummary } from "@/lib/lead-status";
import { markNotificationsRead, memberNotifications, notify } from "@/lib/notifications";
import {
  createRazorpayPayment,
  resolvePaymentProvider,
  STRIPE_NOT_READY,
} from "@/lib/payments";
import { mutateStore, getStoreConfig } from "@/lib/store/repository";
import { formatINR } from "@/lib/store/schema";
import type {
  LeadRecord,
  LeadRequest,
  Member,
  MemberGender,
  PayoutRequest,
  ReferralAttribution,
  StoreConfig,
} from "@/lib/store/schema";

function now() {
  return new Date().toISOString();
}

function id(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`.toUpperCase();
}

export function normalizeReferralCode(value: string) {
  return value.trim().toUpperCase();
}

function nextReferralCode(config: StoreConfig) {
  const used = new Set(config.members.map((member) => member.referralCode));
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const code = `SNN-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    if (!used.has(code)) return code;
  }
  return `SNN-${Date.now().toString(36).toUpperCase()}`;
}

export function maskName(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "Member";
  if (parts.length === 1) {
    const first = parts[0];
    return `${first.slice(0, 1)}${"*".repeat(Math.max(first.length - 1, 2))}`;
  }
  return `${parts[0].slice(0, 1)}****${parts[0].slice(-1)} ${parts[parts.length - 1].slice(0, 1)}.`;
}

export function qualifiedReferralCount(config: StoreConfig, memberId: string) {
  return config.attributions.filter(
    (entry) => entry.referrerId === memberId && entry.qualified,
  ).length;
}

export function directReferralCount(config: StoreConfig, memberId: string) {
  return config.attributions.filter((entry) => entry.referrerId === memberId).length;
}

export function rewardUnlocked(config: StoreConfig, memberId: string) {
  return qualifiedReferralCount(config, memberId) >= config.referral.level1Cap;
}

function findMemberByCode(config: StoreConfig, code: string) {
  const normalized = normalizeReferralCode(code);
  return config.members.find(
    (member) => member.active && member.referralCode === normalized,
  );
}

const allowedGenders: MemberGender[] = ["male", "female", "other"];

export async function registerMember(input: {
  name: string;
  email: string;
  phone?: string;
  age?: number | string;
  gender?: string;
  location?: string;
  udid?: string;
  password: string;
  referralCode?: string;
  partnerOptIn?: boolean;
  source?: ReferralAttribution["source"];
}) {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  const phone = normalizeIndianMobile(input.phone || "");
  const age = Number(input.age);
  const gender = (input.gender || "").trim().toLowerCase() as MemberGender;
  const location = (input.location || "").trim();
  const udid = (input.udid || "").trim();
  const password = input.password;
  const referralCode = input.referralCode ? normalizeReferralCode(input.referralCode) : "";

  if (name.length < 2) throw new Error("Enter your full name");
  if (!Number.isInteger(age) || age < 18 || age > 120) {
    throw new Error("Enter a valid age of 18 or above");
  }
  if (!allowedGenders.includes(gender)) throw new Error("Select gender");
  if (location.length < 2) throw new Error("Enter your location");
  if (!isValidIndianMobile(phone)) throw new Error("Enter a valid 10-digit mobile number");
  if (!email.includes("@")) throw new Error("Enter a valid email");
  if (password.length < 8) throw new Error("Password must be at least 8 characters");

  let created: Member | null = null;

  await mutateStore((config) => {
    if (config.members.some((member) => member.email === email)) {
      throw new Error("An account with this email already exists");
    }
    if (config.members.some((member) => phonesMatch(member.phone, phone))) {
      throw new Error("An account with this mobile number already exists");
    }

    let referrer: Member | undefined;
    if (referralCode) {
      referrer = findMemberByCode(config, referralCode);
      if (!referrer) throw new Error("Referral code is not valid");
      if (referrer.email === email || phonesMatch(referrer.phone, phone)) {
        throw new Error("You cannot use your own referral code");
      }
      if (directReferralCount(config, referrer.id) >= config.referral.level1Cap) {
        throw new Error(
          `This referral code has reached the Level 1 limit of ${config.referral.level1Cap}`,
        );
      }
    }

    const { hash, salt } = hashPassword(password);
    created = {
      id: id("M"),
      name,
      email,
      phone,
      age,
      gender,
      location,
      phoneVerified: false,
      udid,
      passwordHash: hash,
      passwordSalt: salt,
      referralCode: nextReferralCode(config),
      referredByCode: referrer?.referralCode,
      referredByMemberId: referrer?.id,
      partnerOptIn: input.partnerOptIn !== false,
      active: true,
      createdAt: now(),
    };
    config.members = [created, ...config.members];

    if (referrer && created) {
      const attribution: ReferralAttribution = {
        id: id("R"),
        referrerId: referrer.id,
        referredMemberId: created.id,
        codeUsed: referrer.referralCode,
        source: input.source || (referralCode ? "code" : "link"),
        qualified: true,
        createdAt: now(),
      };
      config.attributions = [attribution, ...config.attributions];
    }

    notify(config, {
      audience: "admin",
      title: referrer ? "New referral joined" : "New member joined",
      body: `${name} · ${phone}${referrer ? ` · referred by ${referrer.name} (${referrer.referralCode})` : ""}`,
      link: referrer ? "members:attributions" : "members",
    });
    if (referrer) {
      const cap = config.referral.level1Cap;
      const count = qualifiedReferralCount(config, referrer.id);
      notify(config, {
        audience: "member",
        memberId: referrer.id,
        title: "New referral joined",
        body: `${maskName(name)} joined with your code. Progress: ${count} of ${cap}.`,
        link: "/partner",
      });
      if (count === cap) {
        notify(config, {
          audience: "admin",
          title: "Referral target reached",
          body: `${referrer.name} reached ${cap} referrals. Review the reward.`,
          link: "payouts",
        });
        notify(config, {
          audience: "member",
          memberId: referrer.id,
          title: "Referral target reached",
          body: `You reached ${cap} referrals. Admin will review your reward.`,
          link: "/partner",
        });
      }
    }
  });

  if (!created) throw new Error("Could not create account");
  return toPublicMember(created);
}

export async function loginMember(identifier: string, password: string, udid?: string) {
  const raw = identifier.trim();
  const email = raw.toLowerCase();
  const phone = normalizeIndianMobile(raw);
  const config = await getStoreConfig();
  const member = config.members.find((entry) => {
    if (entry.email === email) return true;
    return Boolean(phone) && phonesMatch(entry.phone, phone);
  });
  if (!member || !member.active) throw new Error("Invalid mobile/email or password");
  if (!verifyPassword(password, member.passwordHash, member.passwordSalt)) {
    throw new Error("Invalid mobile/email or password");
  }
  const nextUdid = udid?.trim();
  if (nextUdid && member.udid !== nextUdid) {
    await mutateStore((store) => {
      store.members = store.members.map((entry) =>
        entry.id === member.id ? { ...entry, udid: nextUdid } : entry,
      );
    });
    member.udid = nextUdid;
  }
  return member;
}

export async function partnerDashboard(memberId: string) {
  const config = await getStoreConfig();
  const member = config.members.find((entry) => entry.id === memberId);
  if (!member) throw new Error("Account not found");

  const referrals = config.attributions
    .filter((entry) => entry.referrerId === memberId)
    .map((entry) => {
      const referred = config.members.find((item) => item.id === entry.referredMemberId);
      return {
        id: entry.id,
        name: maskName(referred?.name || "Member"),
        date: new Date(entry.createdAt).toLocaleDateString("en-IN"),
        qualified: entry.qualified,
        source: entry.source,
      };
    });

  const qualifiedCount = referrals.filter((entry) => entry.qualified).length;
  const unlocked = qualifiedCount >= config.referral.level1Cap;
  const payouts = config.payoutRequests.filter((entry) => entry.memberId === memberId);
  const leadRequests = config.leadRequests.filter((entry) => entry.memberId === memberId);
  // Reserved contacts stay hidden until the member has paid for them.
  const unlockedLeadIds = new Set(
    leadRequests
      .filter((entry) => entry.status === "paid" || entry.status === "fulfilled")
      .flatMap((entry) => entry.assignedLeadIds),
  );
  const openLeadRequest = leadRequests.some(
    (entry) => entry.status === "submitted" || entry.status === "approved",
  );
  const notifications = memberNotifications(config, memberId).map((note) =>
    enrichUnlockNotification(config, memberId, note),
  );
  const assignedLeads = config.leadPool
    .filter((lead) => lead.assignedToMemberId === memberId && unlockedLeadIds.has(lead.id))
    .map((lead) => ({
      id: lead.id,
      name: lead.name,
      phone: lead.phone,
      email: lead.email || "",
      packageInterest: lead.packageInterest,
      notes: lead.notes || "",
      status: lead.status,
    }));

  const openPayout = payouts.find((entry) =>
    ["submitted", "approved"].includes(entry.status),
  );
  const paidPayout = payouts.find((entry) => entry.status === "paid");
  // Admin can approve before the member has sent bank details.
  const needsBankDetails = openPayout?.status === "approved" && !openPayout.accountNumber;

  return {
    member: toPublicMember(member),
    programName: config.referral.programName,
    level1Cap: config.referral.level1Cap,
    qualifiedCount,
    unlocked,
    rewardsEnabled: config.referral.rewardsEnabled,
    withdrawalsEnabled: config.referral.withdrawalsEnabled,
    rewardAmount: config.referral.rewardAmount,
    leadCost: config.referral.leadCost,
    leadRequestsEnabled: config.referral.leadRequestsEnabled,
    needsBankDetails,
    canRequestPayout:
      config.referral.rewardsEnabled &&
      config.referral.withdrawalsEnabled &&
      (needsBankDetails ||
        (unlocked && config.referral.rewardAmount > 0 && !openPayout && !paidPayout)),
    canRequestLeads:
      config.referral.leadRequestsEnabled &&
      qualifiedCount < config.referral.level1Cap &&
      !openLeadRequest,
    hasOpenLeadRequest: openLeadRequest,
    paymentProvider: resolvePaymentProvider(config),
    referrals,
    payouts,
    leadRequests: leadRequests.map(({ gatewayOrderId: _gateway, ...entry }) => entry),
    assignedLeads,
    notifications: notifications.slice(0, 30),
    unreadNotifications: notifications.filter((entry) => !entry.read).length,
    levels: config.referral.levels,
    sequentialUnlock: config.referral.sequentialUnlock,
  };
}

export async function submitPayoutRequest(
  memberId: string,
  input: {
    fullName: string;
    phone: string;
    bankName: string;
    accountNumber: string;
    ifsc: string;
  },
) {
  let created: PayoutRequest | null = null;
  await mutateStore((config) => {
    const member = config.members.find((entry) => entry.id === memberId);
    if (!member) throw new Error("Account not found");
    if (!config.referral.rewardsEnabled || !config.referral.withdrawalsEnabled) {
      throw new Error("Reward payouts are not enabled yet");
    }
    const bank = {
      fullName: input.fullName.trim() || member.name,
      phone: input.phone.trim() || member.phone,
      bankName: input.bankName.trim(),
      accountNumber: input.accountNumber.trim(),
      ifsc: input.ifsc.trim().toUpperCase(),
    };
    if (!bank.bankName || !bank.accountNumber || !bank.ifsc) {
      throw new Error("Bank name, account number and IFSC are required");
    }
    const approved = config.payoutRequests.find(
      (entry) =>
        entry.memberId === memberId && entry.status === "approved" && !entry.accountNumber,
    );
    if (approved) {
      Object.assign(approved, bank);
      created = approved;
      notify(config, {
        audience: "admin",
        title: "Bank details added",
        body: `${member.name} added bank details for the approved ${formatINR(approved.amount)} reward. Ready to pay.`,
        link: "payouts",
      });
      return;
    }
    if (!rewardUnlocked(config, memberId)) {
      throw new Error(`Reward unlocks after ${config.referral.level1Cap} qualified referrals`);
    }
    if (config.referral.rewardAmount <= 0) {
      throw new Error("Admin has not set the reward amount yet");
    }
    const existing = config.payoutRequests.find(
      (entry) =>
        entry.memberId === memberId &&
        ["submitted", "approved", "paid"].includes(entry.status),
    );
    if (existing) throw new Error("A payout request is already in progress or paid");

    created = {
      id: id("PAY"),
      memberId,
      amount: config.referral.rewardAmount,
      referralCount: qualifiedReferralCount(config, memberId),
      ...bank,
      status: "submitted",
      createdAt: now(),
    };
    config.payoutRequests = [created, ...config.payoutRequests];
    notify(config, {
      audience: "admin",
      title: "Reward payout requested",
      body: `${member.name} requested ${formatINR(created.amount)}.`,
      link: "payouts",
    });
  });
  if (!created) throw new Error("Could not submit payout request");
  return created;
}

export async function submitLeadRequest(memberId: string, quantity: number) {
  let created: LeadRequest | null = null;
  await mutateStore((config) => {
    if (!config.referral.leadRequestsEnabled) {
      throw new Error("Referral requests are currently closed");
    }
    const qty = Math.floor(quantity);
    if (!Number.isFinite(qty) || qty < 1 || qty > 20) throw new Error("Request between 1 and 20 referrals");
    if (qualifiedReferralCount(config, memberId) >= config.referral.level1Cap) {
      throw new Error("Level 1 is already complete");
    }
    const member = config.members.find((entry) => entry.id === memberId);
    if (!member) throw new Error("Account not found");
    if (
      config.leadRequests.some(
        (entry) =>
          entry.memberId === memberId &&
          (entry.status === "submitted" || entry.status === "approved"),
      )
    ) {
      throw new Error("You already have a referral request in progress");
    }
    const unitCost = config.referral.leadCost;
    created = {
      id: id("LR"),
      memberId,
      quantity: qty,
      unitCost,
      totalCost: qty * unitCost,
      status: "submitted",
      assignedLeadIds: [],
      createdAt: now(),
    };
    config.leadRequests = [created, ...config.leadRequests];
    notify(config, {
      audience: "admin",
      title: "New referral request",
      body: `${member.name} requested ${qty} referral contacts (${formatINR(created.totalCost)}). Review and approve.`,
      link: "leads",
    });
  });
  if (!created) throw new Error("Could not submit referral request");
  return created;
}

export async function adminUpdateMember(
  memberId: string,
  patch: Partial<
    Pick<Member, "active" | "partnerOptIn" | "name" | "phone" | "age" | "gender" | "location">
  >,
) {
  await mutateStore((config) => {
    const current = config.members.find((member) => member.id === memberId);
    if (!current) throw new Error("Member not found");

    const nextPhone =
      patch.phone !== undefined ? normalizeIndianMobile(patch.phone) || patch.phone.trim() : current.phone;
    if (patch.phone !== undefined && nextPhone && !isValidIndianMobile(nextPhone)) {
      throw new Error("Enter a valid 10-digit mobile number");
    }
    if (
      nextPhone &&
      config.members.some(
        (member) => member.id !== memberId && phonesMatch(member.phone, nextPhone),
      )
    ) {
      throw new Error("An account with this mobile number already exists");
    }

    config.members = config.members.map((member) => {
      if (member.id !== memberId) return member;
      return {
        ...member,
        ...(patch.active !== undefined ? { active: patch.active } : {}),
        ...(patch.partnerOptIn !== undefined ? { partnerOptIn: patch.partnerOptIn } : {}),
        ...(patch.name !== undefined ? { name: patch.name.trim() } : {}),
        ...(patch.phone !== undefined ? { phone: nextPhone } : {}),
        ...(patch.age !== undefined ? { age: Number(patch.age) || 0 } : {}),
        ...(patch.gender !== undefined ? { gender: patch.gender } : {}),
        ...(patch.location !== undefined ? { location: patch.location.trim() } : {}),
      };
    });
  });
}

export async function adminSetAttributionQualified(idValue: string, qualified: boolean) {
  await mutateStore((config) => {
    config.attributions = config.attributions.map((entry) =>
      entry.id === idValue ? { ...entry, qualified } : entry,
    );
  });
}

const activePayoutStatuses: PayoutRequest["status"][] = ["submitted", "approved", "paid"];

/** Approve a reward for a member who reached the target but has not requested it. */
export async function adminApproveReward(memberId: string) {
  await mutateStore((config) => {
    const member = config.members.find((entry) => entry.id === memberId);
    if (!member) throw new Error("Member not found");
    if (!config.referral.rewardsEnabled) {
      throw new Error("Turn Rewards on in Referral settings first");
    }
    if (config.referral.rewardAmount <= 0) {
      throw new Error("Set the reward amount in Referral settings first");
    }
    if (!rewardUnlocked(config, memberId)) {
      throw new Error("This member has not reached the referral target");
    }
    if (
      config.payoutRequests.some(
        (entry) => entry.memberId === memberId && activePayoutStatuses.includes(entry.status),
      )
    ) {
      throw new Error("This member already has a reward request");
    }
    config.payoutRequests = [
      {
        id: id("PAY"),
        memberId,
        amount: config.referral.rewardAmount,
        referralCount: qualifiedReferralCount(config, memberId),
        fullName: member.name,
        phone: member.phone,
        bankName: "",
        accountNumber: "",
        ifsc: "",
        status: "approved",
        createdAt: now(),
        reviewedAt: now(),
      },
      ...config.payoutRequests,
    ];
    notify(config, {
      audience: "member",
      memberId,
      title: "Reward approved",
      body: `Your ${formatINR(config.referral.rewardAmount)} reward is approved. Add your bank details on the Partner page so we can pay you.`,
      link: "/partner",
    });
  });
}

export async function adminReviewPayout(
  payoutId: string,
  status: PayoutRequest["status"],
  changes: Partial<
    Pick<PayoutRequest, "adminRemark" | "paymentRef" | "bankName" | "accountNumber" | "ifsc">
  > = {},
) {
  await mutateStore((config) => {
    const payout = config.payoutRequests.find((entry) => entry.id === payoutId);
    if (!payout) throw new Error("Payout request not found");
    if (payout.status === "paid" && status !== "paid") {
      throw new Error("A paid reward cannot be changed back");
    }
    if (
      activePayoutStatuses.includes(status) &&
      config.payoutRequests.some(
        (entry) =>
          entry.id !== payoutId &&
          entry.memberId === payout.memberId &&
          activePayoutStatuses.includes(entry.status),
      )
    ) {
      throw new Error("This member already has another active reward request");
    }
    const paymentRef = (changes.paymentRef ?? payout.paymentRef ?? "").trim();
    if (status === "paid" && !paymentRef) {
      throw new Error("Enter the bank / UPI payment reference before marking paid");
    }
    const previous = payout.status;
    Object.assign(payout, {
      status,
      paymentRef,
      adminRemark: changes.adminRemark ?? payout.adminRemark,
      bankName: changes.bankName?.trim() ?? payout.bankName,
      accountNumber: changes.accountNumber?.trim() ?? payout.accountNumber,
      ifsc: changes.ifsc?.trim().toUpperCase() ?? payout.ifsc,
      reviewedAt: now(),
    });
    if (previous === status) return;
    const remark = payout.adminRemark ? ` Note: ${payout.adminRemark}` : "";
    const messages: Partial<Record<PayoutRequest["status"], [string, string]>> = {
      approved: [
        "Reward approved",
        payout.accountNumber
          ? `Your ${formatINR(payout.amount)} reward is approved. Payment will be sent soon.`
          : `Your ${formatINR(payout.amount)} reward is approved. Add your bank details on the Partner page.`,
      ],
      paid: ["Reward paid", `${formatINR(payout.amount)} has been sent. Reference ${paymentRef}.`],
      rejected: ["Reward request rejected", `Your reward request was not approved.${remark}`],
    };
    const message = messages[status];
    if (message) {
      notify(config, {
        audience: "member",
        memberId: payout.memberId,
        title: message[0],
        body: message[1],
        link: "/partner",
      });
    }
  });
}

export async function adminSaveLead(lead: Partial<LeadRecord> & { name: string; phone: string }) {
  let saved: LeadRecord | null = null;
  await mutateStore((config) => {
    if (lead.id) {
      config.leadPool = config.leadPool.map((entry) =>
        entry.id === lead.id
          ? {
              ...entry,
              name: lead.name.trim(),
              phone: lead.phone.trim(),
              email: lead.email?.trim() || "",
              packageInterest: lead.packageInterest?.trim() || entry.packageInterest,
              notes: lead.notes?.trim() || "",
              status: lead.status || entry.status,
            }
          : entry,
      );
      saved = config.leadPool.find((entry) => entry.id === lead.id) || null;
      return;
    }
    saved = {
      id: id("LD"),
      name: lead.name.trim(),
      phone: lead.phone.trim(),
      email: lead.email?.trim() || "",
      packageInterest: lead.packageInterest?.trim() || "Umrah package",
      notes: lead.notes?.trim() || "",
      status: "available",
      createdAt: now(),
    };
    config.leadPool = [saved, ...config.leadPool];
  });
  if (!saved) throw new Error("Could not save lead");
  return saved;
}

export async function adminDeleteLead(leadId: string) {
  await mutateStore((config) => {
    const lead = config.leadPool.find((entry) => entry.id === leadId);
    if (lead?.status === "assigned") {
      throw new Error("Assigned leads cannot be deleted");
    }
    config.leadPool = config.leadPool.filter((entry) => entry.id !== leadId);
  });
}

export type LeadReviewAction = "approve" | "paid" | "reject";

function memberName(config: StoreConfig, memberId: string) {
  return config.members.find((entry) => entry.id === memberId)?.name || "Member";
}

function releaseLeads(config: StoreConfig, request: LeadRequest) {
  const ids = new Set(request.assignedLeadIds);
  config.leadPool = config.leadPool.map((lead) =>
    ids.has(lead.id) && lead.status === "assigned"
      ? { ...lead, status: "available", assignedToMemberId: undefined }
      : lead,
  );
  request.assignedLeadIds = [];
}

/**
 * approve: reserve contacts and ask the member to pay.
 * paid: record an offline payment (bank transfer, cash) and unlock the contacts.
 * reject: close the request and put any reserved contacts back in the pool.
 */
export async function adminReviewLeadRequest(
  requestId: string,
  action: LeadReviewAction,
  adminRemark?: string,
) {
  await mutateStore((config) => {
    const request = config.leadRequests.find((entry) => entry.id === requestId);
    if (!request) throw new Error("Referral request not found");
    const remark = adminRemark?.trim() || undefined;
    const count = `${request.quantity} referral contact${request.quantity === 1 ? "" : "s"}`;

    if (action === "reject") {
      if (request.status !== "submitted" && request.status !== "approved") {
        throw new Error("Only requests waiting for review or payment can be rejected");
      }
      releaseLeads(config, request);
      request.status = "rejected";
      request.adminRemark = remark;
      request.reviewedAt = now();
      notify(config, {
        audience: "member",
        memberId: request.memberId,
        title: "Referral request rejected",
        body: `Your request for ${count} was not approved.${remark ? ` Note: ${remark}` : ""}`,
        link: "/partner",
      });
      return;
    }

    if (action === "paid") {
      if (request.status !== "approved") {
        throw new Error("Approve the request before recording a payment");
      }
      request.status = "paid";
      request.paymentProvider = "manual";
      request.paymentRef = remark || "Recorded by admin";
      request.paidAt = now();
      request.reviewedAt = now();
      notify(config, {
        audience: "member",
        memberId: request.memberId,
        title: "Referral contacts unlocked",
        body: unlockedContactBody(config, request, "Payment confirmed."),
        link: "/partner#contacts",
      });
      notify(config, {
        audience: "admin",
        title: "Referral contacts unlocked",
        body: `${memberName(config, request.memberId)} can now see ${count}.`,
        link: "leads",
      });
      return;
    }

    // Requests marked paid in the older flow still need their contacts shared.
    const legacyPaid = request.status === "paid" && request.assignedLeadIds.length === 0;
    if (request.status !== "submitted" && !legacyPaid) {
      throw new Error("This request has already been reviewed");
    }
    const available = config.leadPool.filter((lead) => lead.status === "available");
    if (available.length < request.quantity) {
      throw new Error(
        `Only ${available.length} contacts are available in the lead pool. Add ${request.quantity - available.length} more first.`,
      );
    }
    const assignedIds = available.slice(0, request.quantity).map((lead) => lead.id);
    config.leadPool = config.leadPool.map((lead) =>
      assignedIds.includes(lead.id)
        ? { ...lead, status: "assigned", assignedToMemberId: request.memberId }
        : lead,
    );
    request.assignedLeadIds = assignedIds;
    request.status = legacyPaid ? "paid" : "approved";
    request.adminRemark = remark;
    request.reviewedAt = now();
    notify(config, {
      audience: "member",
      memberId: request.memberId,
      title: legacyPaid ? "Referral contacts unlocked" : "Referral request approved",
      body: legacyPaid
        ? unlockedContactBody(config, request, "Your contacts are now visible.")
        : `Your request for ${count} is approved. Pay ${formatINR(request.totalCost)} on the Partner page to view them.`,
      link: legacyPaid ? "/partner#contacts" : "/partner",
    });
  });
}

function completeLeadPayment(
  config: StoreConfig,
  request: LeadRequest,
  payment: { provider: string; ref: string },
) {
  request.status = "paid";
  request.paymentProvider = payment.provider;
  request.paymentRef = payment.ref;
  request.paidAt = now();
  const count = `${request.quantity} referral contact${request.quantity === 1 ? "" : "s"}`;
  notify(config, {
    audience: "admin",
    title: "Referral payment received",
    body: `${memberName(config, request.memberId)} paid ${formatINR(request.totalCost)} for ${count} (${payment.ref}). ${contactSummary(config, request.assignedLeadIds).join("; ")}`,
    link: "leads",
  });
  notify(config, {
    audience: "member",
    memberId: request.memberId,
    title: "Payment received",
    body: unlockedContactBody(config, request, "Payment received."),
    link: "/partner#contacts",
  });
}

function enrichUnlockNotification(
  config: StoreConfig,
  memberId: string,
  note: ReturnType<typeof memberNotifications>[number],
) {
  const unlockNote =
    note.title === "Payment received" || note.title === "Referral contacts unlocked";
  if (!unlockNote || note.body.includes("These contacts are now unlocked")) return note;
  const ids = config.leadRequests
    .filter(
      (request) =>
        request.memberId === memberId &&
        (request.status === "paid" || request.status === "fulfilled"),
    )
    .flatMap((request) => request.assignedLeadIds);
  const lines = contactSummary(config, ids);
  if (!lines.length) return note;
  return {
    ...note,
    body: `${note.body}\n\nThese contacts are now unlocked on your Partner page:\n${lines.join("\n")}`,
  };
}

function unlockedContactBody(config: StoreConfig, request: LeadRequest, leadIn: string) {
  const lines = contactSummary(config, request.assignedLeadIds);
  const count = `${request.quantity} referral contact${request.quantity === 1 ? "" : "s"}`;
  if (!lines.length) {
    return `${leadIn} Your ${count} are unlocked on the Partner page.`;
  }
  return `${leadIn} These contacts are now unlocked on your Partner page:\n${lines.join("\n")}`;
}

function findPayableRequest(config: StoreConfig, memberId: string, requestId: string) {
  const request = config.leadRequests.find(
    (entry) => entry.id === requestId && entry.memberId === memberId,
  );
  if (!request) throw new Error("Referral request not found");
  if (request.status === "paid" || request.status === "fulfilled") {
    throw new Error("This request is already paid");
  }
  if (request.status !== "approved") {
    throw new Error("Admin has not approved this request yet");
  }
  return request;
}

/** Demo payments complete at once; Razorpay returns an order for the browser to pay. */
export async function startLeadPayment(memberId: string, requestId: string) {
  const config = await getStoreConfig();
  const request = findPayableRequest(config, memberId, requestId);
  const provider = resolvePaymentProvider(config);
  if (provider === "stripe") throw new Error(STRIPE_NOT_READY);

  if (provider === "razorpay") {
    const payment = await createRazorpayPayment({
      amount: request.totalCost,
      receipt: request.id,
      notes: { memberId, purpose: "referral contacts" },
    });
    await mutateStore((latest) => {
      findPayableRequest(latest, memberId, requestId).gatewayOrderId = payment.razorpayOrderId;
    });
    return { paid: false, payment };
  }

  await mutateStore((latest) => {
    const payable = findPayableRequest(latest, memberId, requestId);
    completeLeadPayment(latest, payable, { provider: "mock", ref: `MOCK-${payable.id}` });
  });
  return { paid: true };
}

export async function confirmLeadPayment(
  memberId: string,
  requestId: string,
  razorpayOrderId: string,
  razorpayPaymentId: string,
) {
  await mutateStore((config) => {
    const existing = config.leadRequests.find(
      (entry) => entry.id === requestId && entry.memberId === memberId,
    );
    // The browser can retry after a network drop; the first confirmation wins.
    if (existing?.status === "paid" && existing.paymentRef === razorpayPaymentId) return;
    const request = findPayableRequest(config, memberId, requestId);
    if (request.gatewayOrderId !== razorpayOrderId) {
      throw new Error("This payment does not belong to this request");
    }
    completeLeadPayment(config, request, { provider: "razorpay", ref: razorpayPaymentId });
  });
}

export async function markMemberNotificationsRead(memberId: string) {
  await mutateStore((config) => {
    markNotificationsRead(
      config,
      (entry) => entry.audience === "member" && entry.memberId === memberId,
    );
  });
}

export async function markAdminNotificationsRead(ids?: string[]) {
  await mutateStore((config) => {
    markNotificationsRead(
      config,
      (entry) => entry.audience === "admin" && (!ids || ids.includes(entry.id)),
    );
  });
}