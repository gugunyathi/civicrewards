import { createServerFn } from "@tanstack/react-start";
import { getSupabaseAdmin } from "./supabaseAdmin";

// "Shadow Councillor" — any 2026 election candidate (election_2026_candidates)
// can claim their own public profile for a once-off R20 payment via
// Paystack. Payment verification IS the gate here, not manual approval
// like civicrewards_councillors. See
// sql/2026-10-22-shadow-councillor-claims.sql for the schema and the known
// gaps (no identity check beyond payment, no edit-after-claim yet).

export const CLAIM_PRICE_ZAR = 20;

export interface ShadowCouncillorClaim {
  candidateId: number;
  fullName: string;
  phoneNumber: string | null;
  email: string | null;
  whatsappNumber: string | null;
  photoUrl: string | null;
  bio: string | null;
  paidAt: string;
}

interface ShadowClaimRow {
  candidate_id: number;
  full_name: string;
  phone_number: string | null;
  email: string | null;
  whatsapp_number: string | null;
  photo_url: string | null;
  bio: string | null;
  paid_at: string;
}

function toClaim(row: ShadowClaimRow): ShadowCouncillorClaim {
  return {
    candidateId: row.candidate_id,
    fullName: row.full_name,
    phoneNumber: row.phone_number,
    email: row.email,
    whatsappNumber: row.whatsapp_number,
    photoUrl: row.photo_url,
    bio: row.bio,
    paidAt: row.paid_at,
  };
}

function validateClaimLookup(data: unknown): { candidateIds: number[] } {
  const ids = (data as { candidateIds?: unknown })?.candidateIds;
  if (!Array.isArray(ids) || !ids.every((n) => typeof n === "number")) {
    throw new Error("candidateIds must be an array of numbers");
  }
  return { candidateIds: ids };
}

// Public, batched — the ward page looks up claimed/unclaimed state for
// every candidate on the page in one round trip instead of one per card.
export const getShadowClaimsForCandidates = createServerFn({ method: "POST" })
  .validator(validateClaimLookup)
  .handler(async ({ data }): Promise<ShadowCouncillorClaim[]> => {
    if (data.candidateIds.length === 0) return [];
    const admin = getSupabaseAdmin();
    const { data: rows, error } = await admin
      .from("shadow_councillor_claims")
      .select(
        "candidate_id, full_name, phone_number, email, whatsapp_number, photo_url, bio, paid_at",
      )
      .in("candidate_id", data.candidateIds);
    if (error) throw new Error(error.message);
    return (rows ?? []).map(toClaim);
  });

function validateSubmitClaim(data: unknown): {
  candidateId: number;
  paymentReference: string;
  email: string;
  phoneNumber: string;
  whatsappNumber: string;
  bio: string;
  photoUrl: string;
} {
  const d = data as Record<string, unknown>;
  if (typeof d?.["candidateId"] !== "number") throw new Error("candidateId is required");
  if (typeof d?.["paymentReference"] !== "string" || !d["paymentReference"].trim()) {
    throw new Error("paymentReference is required");
  }
  if (typeof d?.["email"] !== "string" || !d["email"].trim()) throw new Error("email is required");
  return {
    candidateId: d["candidateId"],
    paymentReference: d["paymentReference"].trim(),
    email: d["email"].trim(),
    phoneNumber: typeof d["phoneNumber"] === "string" ? d["phoneNumber"].trim() : "",
    whatsappNumber: typeof d["whatsappNumber"] === "string" ? d["whatsappNumber"].trim() : "",
    bio: typeof d["bio"] === "string" ? d["bio"].trim() : "",
    photoUrl: typeof d["photoUrl"] === "string" ? d["photoUrl"].trim() : "",
  };
}

// Verifies the Paystack transaction server-side (never trust the client's
// "payment succeeded" callback alone) before writing anything. The
// candidate_id unique constraint is the real race-safety net: if two
// people pay for the same candidate at once, only the first insert
// succeeds and the second gets a clear "already claimed" error — they'd
// need a manual refund from Thami, there's no auto-refund path yet.
export const submitShadowCouncillorClaim = createServerFn({ method: "POST" })
  .validator(validateSubmitClaim)
  .handler(async ({ data }): Promise<{ success: true }> => {
    const admin = getSupabaseAdmin();

    const { data: candidate, error: candidateError } = await admin
      .from("election_2026_candidates")
      .select("id, candidate_name")
      .eq("id", data.candidateId)
      .maybeSingle();
    if (candidateError) throw new Error(candidateError.message);
    if (!candidate) throw new Error("Candidate not found");

    const secretKey = process.env["PAYSTACK_SECRET_KEY"];
    if (!secretKey) throw new Error("Paystack is not configured on this server");

    const verifyResponse = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(data.paymentReference)}`,
      { headers: { Authorization: `Bearer ${secretKey}` } },
    );
    const payload = (await verifyResponse.json()) as {
      status: boolean;
      message?: string;
      data?: { status: string; amount: number; currency: string; paid_at: string | null };
    };
    if (!verifyResponse.ok || !payload.status || !payload.data) {
      throw new Error(payload.message ?? "Could not verify payment with Paystack");
    }
    const tx = payload.data;
    if (tx.status !== "success")
      throw new Error(`Payment was not successful (status: ${tx.status})`);
    if (tx.currency !== "ZAR") throw new Error(`Unexpected transaction currency: ${tx.currency}`);
    const amountZar = tx.amount / 100;
    if (amountZar < CLAIM_PRICE_ZAR) {
      throw new Error(
        `Payment amount (R${amountZar}) is below the R${CLAIM_PRICE_ZAR} claim price`,
      );
    }

    const { error: insertError } = await admin.from("shadow_councillor_claims").insert({
      candidate_id: data.candidateId,
      full_name: candidate.candidate_name,
      phone_number: data.phoneNumber || null,
      email: data.email,
      whatsapp_number: data.whatsappNumber || null,
      photo_url: data.photoUrl || null,
      bio: data.bio || null,
      payment_reference: data.paymentReference,
      payment_amount_zar: amountZar,
      paid_at: tx.paid_at ?? new Date().toISOString(),
    });
    if (insertError) {
      if (insertError.code === "23505") {
        throw new Error(
          "This profile has already been claimed, or this payment was already used for a claim. If you were charged, contact support for a refund.",
        );
      }
      throw new Error(insertError.message);
    }

    return { success: true };
  });
