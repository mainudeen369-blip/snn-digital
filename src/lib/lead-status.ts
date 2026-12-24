import type { LeadRecord, LeadRequest, StoreConfig } from "@/lib/store/schema";

type LeadStatusInput = {
  status: string;
  assignedLeadIds?: string[];
};

export function contactsAreVisible(request: LeadStatusInput) {
  return (
    (request.status === "paid" || request.status === "fulfilled") &&
    (request.assignedLeadIds?.length || 0) > 0
  );
}

export function requestNeedsContacts(request: LeadStatusInput) {
  return (
    (request.status === "paid" || request.status === "fulfilled") &&
    (request.assignedLeadIds?.length || 0) === 0
  );
}

export function contactIsVisibleToMember(
  requests: LeadStatusInput[],
  leadId: string,
) {
  return requests.some(
    (request) =>
      contactsAreVisible(request) && (request.assignedLeadIds || []).includes(leadId),
  );
}

/** One label and one hover explanation for each request state. */
export function leadRequestStatusView(
  request: LeadStatusInput,
  audience: "admin" | "member" = "admin",
) {
  if (request.status === "submitted") {
    return {
      label: "Waiting for review",
      tip:
        audience === "member"
          ? "Admin is reviewing your request. Contacts stay hidden until the request is approved and you pay."
          : "The member asked for contacts. Approve to reserve contacts, or Reject to close the request.",
      tone: "bg-white/5 text-silver",
    };
  }
  if (request.status === "approved") {
    return {
      label: "Approved · waiting for payment",
      tip:
        audience === "member"
          ? "Admin reserved your contacts. They stay hidden until you pay. After payment they appear under Your referral contacts."
          : "Contacts are reserved for this member. They stay hidden until the member pays, or until you click Mark paid.",
      tone: "bg-gold-500/15 text-gold-400",
    };
  }
  if (request.status === "rejected") {
    return {
      label: "Rejected",
      tip:
        audience === "member"
          ? "This request was closed. You can send a new request if you still need contacts."
          : "This request was closed. Any reserved contacts went back to the pool.",
      tone: "bg-red-500/15 text-red-300",
    };
  }
  if (requestNeedsContacts(request)) {
    return {
      label: "Paid · contacts not shared yet",
      tip:
        audience === "member"
          ? "Payment is recorded. Admin still needs to attach the contacts. They will appear here after that."
          : "This request was paid in the older flow, before contacts were attached. Click Share contacts now to give them to the member.",
      tone: "bg-gold-500/15 text-gold-400",
    };
  }
  return {
    label: "Paid · member can see contacts",
    tip:
      audience === "member"
        ? "Payment is done. The unlocked contacts are listed under Your referral contacts, and in the payment notification."
        : "Payment is done. The member can see these contacts on the Partner page. Older records that said Contacts shared or Paid · contacts unlocked mean the same finished state.",
    tone: "bg-emerald-500/15 text-emerald-400",
  };
}

export function leadPoolStatusView(
  lead: LeadRecord,
  memberName?: string,
  visibleToMember = false,
) {
  if (lead.status === "available") {
    return {
      label: "Available",
      tip: "This contact is free. It can be given to the next approved request.",
    };
  }
  if (lead.status === "converted") {
    return {
      label: "Converted",
      tip: "This contact became a customer.",
    };
  }
  if (visibleToMember) {
    return {
      label: memberName ? `Visible to ${memberName}` : "Visible to a member",
      tip: memberName
        ? `${memberName} paid, so they can see this contact on the Partner page. Click the name to see every contact shared with them.`
        : "This contact is unlocked for a member.",
    };
  }
  return {
    label: memberName ? `Reserved for ${memberName}` : "Reserved for a member",
    tip: memberName
      ? `Held for ${memberName}. They cannot see the name or phone until payment. Click the name to see the request.`
      : "This contact is reserved for a member and stays hidden until payment.",
  };
}

export function contactSummary(config: StoreConfig, leadIds: string[]) {
  return leadIds
    .map((id) => config.leadPool.find((lead) => lead.id === id))
    .filter((lead): lead is LeadRecord => Boolean(lead))
    .map((lead) => `${lead.name} · ${lead.phone}${lead.notes ? ` · ${lead.notes}` : ""}`);
}

export function contactCountLabel(count: number) {
  return `${count} contact${count === 1 ? "" : "s"}`;
}
