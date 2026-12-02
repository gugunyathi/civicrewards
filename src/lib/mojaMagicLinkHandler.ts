import { getSupabaseAdmin } from "./supabaseAdmin";
import { normalizePhone, findOrCreateUser } from "./residentAuth";

// Server-to-server only — called directly by signal-desk-v4's Moja webhook
// when a resident taps "CivicRewards" in their WhatsApp menu. Moja already
// knows the real WhatsApp number from the live conversation, so this skips
// the OTP round-trip entirely and mints a short-lived, single-use sign-in
// code instead. Separate secret from TELEGRAM_WEBHOOK_SECRET/anything
// resident-facing — this is a trust boundary between two projects, not
// between CivicRewards and its own users.
const SECRET_HEADER = "x-moja-shared-secret";

// Web Crypto, not node:crypto — see src/lib/residentAuth.ts's
// randomBase64Url comment for why a static `node:crypto` import crashes
// client hydration app-wide in dev. timingSafeEqualBuf is a standard
// constant-time compare (fixed-length XOR accumulation, no early exit),
// equally resistant to timing attacks as node:crypto's timingSafeEqual.
function timingSafeEqualBuf(a: Buffer, b: Buffer): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i]! ^ b[i]!;
  return diff === 0;
}

function randomBase64Url(byteLength: number): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function secretMatches(request: Request): boolean {
  const expected = process.env["MOJA_MAGIC_LINK_SECRET"];
  if (!expected) return false;

  const provided = request.headers.get(SECRET_HEADER);
  if (!provided) return false;

  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqualBuf(a, b);
}

function generateMagicCode(): string {
  return randomBase64Url(24);
}

export async function handleMojaMagicLinkRequest(request: Request): Promise<Response> {
  if (request.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), { status: 405 });
  }

  if (!secretMatches(request)) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
  }

  let body: { phoneNumber?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON" }), { status: 400 });
  }

  if (typeof body.phoneNumber !== "string" || !body.phoneNumber.trim()) {
    return new Response(JSON.stringify({ error: "phoneNumber is required" }), { status: 400 });
  }

  try {
    const phoneNumber = normalizePhone(body.phoneNumber);
    const admin = getSupabaseAdmin();
    const user = await findOrCreateUser(admin, { phoneNumber });

    const code = generateMagicCode();
    const { error } = await admin.from("civicrewards_magic_links").insert({
      code,
      phone_number: phoneNumber,
      user_id: user.id,
    });
    if (error) {
      console.error("Failed to create magic link:", error.message);
      return new Response(JSON.stringify({ error: "Could not create sign-in link" }), { status: 500 });
    }

    const baseUrl = process.env["CIVICREWARDS_BASE_URL"] ?? "https://civicrewards.co.za";
    // FLAG (2026-12-02, ReportApp removal): this used to point at this
    // repo's own /ReportApp, which read ?magicToken= via redeemMagicLink
    // (residentAuth.ts) and signed the resident straight in. /ReportApp is
    // gone now — /app is the only resident entry point left, which is
    // CivicRewardsApp (Buildvessel/civicrewardsapp, a separate repo, not in
    // this worktree). NOT VERIFIED: whether CivicRewardsApp's own /app route
    // reads and redeems a ?magicToken= query param the same way. If it
    // doesn't, a resident tapping "CivicRewards" from Moja's WhatsApp menu
    // will land on /app signed OUT instead of being auto-signed-in — check
    // this in the civicrewardsapp repo before relying on this link.
    return new Response(
      JSON.stringify({ url: `${baseUrl}/app?magicToken=${code}` }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  } catch (err) {
    console.error("Moja magic link request failed:", err);
    return new Response(JSON.stringify({ error: "Internal error" }), { status: 500 });
  }
}
