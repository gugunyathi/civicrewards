import { getSupabaseAdmin } from "./supabaseAdmin";

// Telegram's documented mechanism for authenticating inbound webhook
// calls: the secret_token passed to setWebhook comes back on every real
// call as this header. Anyone without it gets rejected before we look at
// the body at all.
const SECRET_HEADER = "x-telegram-bot-api-secret-token";

// Standard constant-time compare (fixed-length XOR accumulation, no early
// exit) instead of node:crypto's timingSafeEqual — see
// src/lib/residentAuth.ts's randomBase64Url comment for why a static
// `node:crypto` import is worth avoiding here too, even though this file
// isn't currently reachable from client code.
function timingSafeEqualBuf(a: Buffer, b: Buffer): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i]! ^ b[i]!;
  return diff === 0;
}

function secretMatches(request: Request): boolean {
  const expected = process.env["TELEGRAM_WEBHOOK_SECRET"];
  if (!expected) return false;

  const provided = request.headers.get(SECRET_HEADER);
  if (!provided) return false;

  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqualBuf(a, b);
}

interface TelegramUpdate {
  message?: {
    message_id: number;
    text?: string;
    chat: { id: number; type: string; title?: string };
    from?: { id?: number; first_name?: string; username?: string };
  };
}

const LINK_COMMAND = /^\s*\/link\s+([A-Za-z0-9]+)\s*$/i;
const START_COMMAND = /^\s*\/start\s+(\S+)\s*$/i;
const REPORT_ENTRY_TRIGGER = /^\s*(\/start|\/report|hi|hello|hey|howzit)\s*[!.?]*\s*$/i;
// Group/supergroup commands always reach the webhook regardless of the
// bot's privacy mode setting (unlike plain-text greetings, which privacy
// mode can hide from us) — Telegram also appends "@botusername" to
// commands typed in a group, so that suffix must be optional here.
const GROUP_APP_TRIGGER = /^\s*\/(report|app)(@\w+)?\s*$/i;

function generateOtpCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

type InlineKeyboardButton =
  { text: string; web_app: { url: string } } | { text: string; url: string };

// Telegram's sendMessage — a plain, free Bot API call. TELEGRAM_BOT_TOKEN
// is read server-side only and never logged; a failure here (e.g. token
// not configured yet) is caught by the caller and just means the OTP
// never arrives, not a crash. `buttons` is optional — existing OTP call
// sites pass none and get byte-for-byte the same plain-text send as before.
// Returns the sent message_id (needed so group sends can be pinned).
async function sendTelegramMessage(
  chatId: number,
  text: string,
  buttons?: InlineKeyboardButton[][],
  parseMode?: "HTML",
): Promise<number> {
  const token = process.env["TELEGRAM_BOT_TOKEN"];
  if (!token) throw new Error("TELEGRAM_BOT_TOKEN is not configured");

  const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      ...(parseMode ? { parse_mode: parseMode } : {}),
      ...(buttons ? { reply_markup: { inline_keyboard: buttons } } : {}),
    }),
  });
  const body = (await response.json().catch(() => null)) as { result?: { message_id?: number } } | null;
  if (!response.ok || !body?.result?.message_id) {
    throw new Error(`Telegram sendMessage failed: ${response.status}`);
  }
  return body.result.message_id;
}

// Best-effort pin — requires the bot to actually have "can_pin_messages"
// admin rights in that specific group, which only a human admin can grant
// (Telegram has no Bot API call to grant a bot its own permissions). Never
// throws: a group where the bot isn't an admin yet should still get the
// Escalate message sent, just not pinned, rather than failing the whole
// send. Logs clearly so this is diagnosable from Vercel logs rather than
// silently doing nothing.
async function tryPinMessage(chatId: number, messageId: number): Promise<boolean> {
  const token = process.env["TELEGRAM_BOT_TOKEN"];
  if (!token) return false;
  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/pinChatMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, message_id: messageId, disable_notification: true }),
    });
    const body = (await response.json().catch(() => null)) as { ok?: boolean; description?: string } | null;
    if (!response.ok || !body?.ok) {
      console.error(
        `Could not pin Escalate message in chat ${chatId} — bot likely isn't an admin with "Pin messages" rights there yet:`,
        body?.description ?? response.status,
      );
      return false;
    }
    return true;
  } catch (error) {
    console.error(`pinChatMessage threw for chat ${chatId}:`, error);
    return false;
  }
}

// Ward 115 proof-of-concept only (DA has not approved wider rollout). Points
// at CivicRewardsApp (Buildvessel/civicrewardsapp — Signal Desk's own copy,
// deployed under the same Vercel team as this site, not a third-party
// account) — it has a real Telegram Mini-App SDK integration (initData/
// start_param detection, see src/utils/telegram.ts there) and its own
// complete PWA manifest/icons/service worker. This repo's own standalone
// /ReportApp page (a Ward-115-only pilot flow) was removed 2 Dec 2026 —
// /app is now the only resident entry point this site has. Served at /app
// on this same domain (see vercel.json's
// rewrite to the civicrewardsapp deployment) rather than a separate
// vercel.app URL — one domain for residents and for the bot. Degrades to a
// plain-text message with no button if that deploy doesn't exist yet
// (CIVIC_APP_URL unset lets a non-production environment override/disable
// the default before the first real deploy).
const CIVIC_APP_URL = process.env["CIVIC_APP_URL"] ?? "https://civicrewards.co.za/app";

async function sendCivicReportEntry(chatId: number): Promise<void> {
  if (!CIVIC_APP_URL) {
    console.error("CIVIC_APP_URL is not configured — sending without a button");
    await sendTelegramMessage(
      chatId,
      "🌟 Welcome to CivicRewards. Report a municipal issue directly to your ward councillor — this pilot covers Ward 115 (Fourways area) only for now.",
    );
    return;
  }
  await sendTelegramMessage(
    chatId,
    "🌟 <b>Welcome to CivicRewards</b>\n\nReport a municipal issue directly to your ward councillor.\n\n<i>Pilot stage: Ward 115 (Fourways area) only.</i>",
    [[{ text: "📣 Escalate", web_app: { url: CIVIC_APP_URL } }]],
    "HTML",
  );
}

// Group/supergroup counterpart to sendCivicReportEntry. Telegram's Bot API
// does not allow an inline keyboard button of type web_app outside a
// private chat (InlineKeyboardButton.web_app is documented as "available
// only in private chats"), so group messages get a plain url button
// instead — it opens the same civicrewards.co.za/app, just as a normal
// link/installed-PWA launch rather than an embedded Telegram Mini App
// WebView. This is why sendCivicReportEntry's web_app button was never
// usable here; it's a platform rule, not something this file got wrong.
//
// A true always-visible icon for every group member, independent of any
// message, is NOT achievable via the public Bot API — confirmed against
// both Telegram's docs and this codebase's own prior attempt
// (scripts/setup-telegram-menu-button.mjs's setChatMenuButton call is
// scoped to private chats only; Telegram's "attachment menu" — the
// mechanism behind built-ins like Wallet appearing in every chat — is a
// per-USER opt-in the user enables themselves in their own Settings > Apps,
// not something a bot can push onto a group for all members). So the
// realistic ceiling in a group is: this message, pinned, with the bot
// re-pinning it if the pin is ever lost (see ensureEscalateEntriesPinned).
// Attempts to pin right after sending; pinning silently no-ops (logged,
// not thrown) until the bot is made an admin with "Pin messages" rights in
// that specific group — a manual step, see this file's final comment block.
async function sendCivicAppLinkToGroup(chatId: number): Promise<number> {
  if (!CIVIC_APP_URL) {
    console.error("CIVIC_APP_URL is not configured — sending without a button");
    return sendTelegramMessage(
      chatId,
      "🌟 CivicRewards: report a municipal issue directly to your ward councillor. Pilot stage, Ward 115 (Fourways area) only.",
    );
  }
  const messageId = await sendTelegramMessage(
    chatId,
    "🌟 <b>CivicRewards</b>\n\nAlready have a reference number and need your councillor to follow up? Tap below.\n\n<i>Pilot stage: Ward 115 (Fourways area) only.</i>",
    [[{ text: "📣 Escalate", url: CIVIC_APP_URL }]],
    "HTML",
  );
  await tryPinMessage(chatId, messageId);
  return messageId;
}

// Scheduled self-healing check (see api/cron/ensure-escalate-pins or
// equivalent — wire this into a daily Vercel Cron). Telegram's Bot API has
// no webhook event for "a message was deleted" or "a pin was removed" in
// regular groups, so there is no way to react to the pin disappearing in
// real time — polling via getChat is the only option. For every verified
// ward group, checks whether its stored escalate_message_id is still the
// chat's actual pinned_message; if it's been deleted, unpinned, or never
// sent, re-sends and re-pins a fresh one. Never throws per-group — one
// group's failure (e.g. bot removed from that chat) shouldn't block the
// rest.
export async function ensureEscalateEntriesPinned(): Promise<{ checked: number; repaired: number }> {
  const token = process.env["TELEGRAM_BOT_TOKEN"];
  if (!token) {
    console.error("ensureEscalateEntriesPinned: TELEGRAM_BOT_TOKEN not configured, skipping");
    return { checked: 0, repaired: 0 };
  }

  const admin = getSupabaseAdmin();
  const { data: links, error } = await admin
    .from("ward_telegram_links")
    .select("id, chat_id, escalate_message_id")
    .eq("verified", true)
    .not("chat_id", "is", null);
  if (error || !links) {
    console.error("ensureEscalateEntriesPinned: could not load ward_telegram_links:", error?.message);
    return { checked: 0, repaired: 0 };
  }

  let repaired = 0;
  for (const link of links) {
    try {
      const res = await fetch(`https://api.telegram.org/bot${token}/getChat?chat_id=${link.chat_id}`);
      const body = (await res.json().catch(() => null)) as {
        ok?: boolean;
        result?: { pinned_message?: { message_id?: number } };
      } | null;

      const stillPinned =
        body?.ok && body.result?.pinned_message?.message_id === link.escalate_message_id;

      if (!stillPinned) {
        const newMessageId = await sendCivicAppLinkToGroup(link.chat_id);
        await admin
          .from("ward_telegram_links")
          .update({ escalate_message_id: newMessageId })
          .eq("id", link.id);
        repaired += 1;
      }
    } catch (error) {
      console.error(`ensureEscalateEntriesPinned: failed for chat ${link.chat_id}:`, error);
    }
  }

  return { checked: links.length, repaired };
}

// Private-chat /start <session_token> — the OTP verification flow for
// anonymous resident report submission (src/lib/reportOtp.ts,
// ReportApp.tsx). Distinct from handleLinkCommand's /link <CODE>, which
// only ever runs in group/supergroup chats for the councillor
// ward-linking feature.
async function handleStartCommand(sessionToken: string, chatId: number): Promise<void> {
  const admin = getSupabaseAdmin();
  const { data: row } = await admin
    .from("report_otp_sessions")
    .select("id, verified, locked, expires_at")
    .eq("session_token", sessionToken)
    .maybeSingle();

  // Unknown/expired/already-resolved session — say nothing back, same
  // "don't leak which case it was" posture as handleLinkCommand.
  if (!row || row.verified || row.locked) return;
  if (new Date(row.expires_at).getTime() < Date.now()) return;

  const otpCode = generateOtpCode();
  const { error } = await admin
    .from("report_otp_sessions")
    .update({ telegram_chat_id: chatId, otp_code: otpCode, otp_sent_at: new Date().toISOString() })
    .eq("id", row.id);
  if (error) {
    console.error("Failed to store OTP:", error.message);
    return;
  }

  try {
    await sendTelegramMessage(
      chatId,
      `Your CivicRewards verification code is ${otpCode}. It expires in 15 minutes. Never share this code with anyone.`,
    );
  } catch (error) {
    // The row is already updated with this code even though the send
    // failed (e.g. bot token not configured yet) — a repeat /start just
    // generates and stores a fresh code and tries again, that's fine and
    // shouldn't crash the webhook either way.
    console.error("Failed to send OTP via Telegram:", error);
  }
}

// Sign-in tokens carry this prefix (see residentAuth.ts) so a single
// Telegram /start payload can be routed to the right OTP table without a
// second round trip — report_otp_sessions (anonymous, per-report) and
// civicrewards_signin_otp_sessions (persistent account) are deliberately
// separate tables, not a shared one with a "purpose" column, since they
// have different lifecycles and one is never supposed to create a user.
const SIGNIN_TOKEN_PREFIX = "signin_";

// Private-chat /start signin_<session_token> — the resident sign-in OTP
// flow (src/lib/residentAuth.ts). Captures the real Telegram user id (not
// just the chat id) since this has to resolve to a stable civicrewards_
// users row across sessions, unlike handleStartCommand's one-off report
// verification.
async function handleSignInStartCommand(
  sessionToken: string,
  chatId: number,
  telegramUserId: number | undefined,
): Promise<void> {
  const admin = getSupabaseAdmin();
  const { data: row } = await admin
    .from("civicrewards_signin_otp_sessions")
    .select("id, verified, locked, expires_at")
    .eq("session_token", sessionToken)
    .maybeSingle();

  if (!row || row.verified || row.locked) return;
  if (new Date(row.expires_at).getTime() < Date.now()) return;
  if (!telegramUserId) return; // can't resolve to a stable account without this

  const otpCode = generateOtpCode();
  const { error } = await admin
    .from("civicrewards_signin_otp_sessions")
    .update({
      telegram_chat_id: telegramUserId,
      otp_code: otpCode,
      otp_sent_at: new Date().toISOString(),
    })
    .eq("id", row.id);
  if (error) {
    console.error("Failed to store sign-in OTP:", error.message);
    return;
  }

  try {
    await sendTelegramMessage(
      chatId,
      `Your CivicRewards sign-in code is ${otpCode}. It expires in 15 minutes. Never share this code with anyone.`,
    );
  } catch (error) {
    console.error("Failed to send sign-in OTP via Telegram:", error);
  }
}

async function handleLinkCommand(
  code: string,
  chatId: number,
  chatTitle: string | null,
): Promise<void> {
  const admin = getSupabaseAdmin();
  const { data: row } = await admin
    .from("ward_telegram_links")
    .select("id, verified")
    .eq("link_code", code.toUpperCase())
    .maybeSingle();

  // Wrong code, or that ward is already verified with a different chat —
  // do nothing. This is a public chat, so we never reply with which case
  // it was.
  if (!row || row.verified) return;

  // Send + pin the Escalate entry immediately on verification, rather than
  // waiting for someone to type /report or /app first — a freshly-linked
  // group should have the entry point visible from the moment it's set up.
  let escalateMessageId: number | null = null;
  try {
    escalateMessageId = await sendCivicAppLinkToGroup(chatId);
  } catch (error) {
    console.error(`Failed to send initial Escalate entry to chat ${chatId}:`, error);
  }

  await admin
    .from("ward_telegram_links")
    .update({
      chat_id: chatId,
      chat_title: chatTitle,
      verified: true,
      verified_at: new Date().toISOString(),
      ...(escalateMessageId ? { escalate_message_id: escalateMessageId } : {}),
    })
    .eq("id", row.id);
}

async function storeGroupMessage(update: NonNullable<TelegramUpdate["message"]>): Promise<void> {
  const admin = getSupabaseAdmin();
  const { data: link } = await admin
    .from("ward_telegram_links")
    .select("ward_number")
    .eq("chat_id", update.chat.id)
    .eq("verified", true)
    .maybeSingle();

  // Bot is in this group, but nobody's claimed/linked it yet — ignore.
  if (!link) return;

  const senderName = update.from?.first_name ?? update.from?.username ?? null;
  await admin.from("ward_telegram_messages").insert({
    ward_number: link.ward_number,
    chat_id: update.chat.id,
    telegram_message_id: update.message_id,
    sender_name: senderName,
    message_text: update.text ?? null,
  });
  // A duplicate (chat_id, telegram_message_id) from a Telegram retry hits
  // the unique constraint and errors — that's fine, we don't need to
  // surface it, Telegram already got its 200 either way.
}

// Handles a raw Telegram webhook POST. Always resolves to a Response;
// never throws, since an unhandled error surfacing as a 500 would make
// Telegram retry the same update indefinitely.
export async function handleTelegramWebhook(request: Request): Promise<Response> {
  if (request.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  if (!secretMatches(request)) {
    return new Response("Unauthorized", { status: 401 });
  }

  try {
    const update = (await request.json()) as TelegramUpdate;
    const message = update.message;

    if (message && (message.chat.type === "group" || message.chat.type === "supergroup")) {
      const linkMatch = message.text?.match(LINK_COMMAND);
      const code = linkMatch?.[1];
      if (code) {
        await handleLinkCommand(code, message.chat.id, message.chat.title ?? null);
      } else if (message.text && GROUP_APP_TRIGGER.test(message.text)) {
        const messageId = await sendCivicAppLinkToGroup(message.chat.id);
        await getSupabaseAdmin()
          .from("ward_telegram_links")
          .update({ escalate_message_id: messageId })
          .eq("chat_id", message.chat.id)
          .eq("verified", true);
      } else {
        await storeGroupMessage(message);
      }
    } else if (message && message.chat.type === "private") {
      const startMatch = message.text?.match(START_COMMAND);
      const token = startMatch?.[1];
      if (token?.startsWith(SIGNIN_TOKEN_PREFIX)) {
        await handleSignInStartCommand(
          token.slice(SIGNIN_TOKEN_PREFIX.length),
          message.chat.id,
          message.from?.id,
        );
      } else if (token) {
        await handleStartCommand(token, message.chat.id);
      } else if (message.text && REPORT_ENTRY_TRIGGER.test(message.text)) {
        // Bare /start (no token), /report, or a plain greeting — none of
        // these match START_COMMAND above (it requires a token), so they
        // fall through here. Checked last, after every token-bearing /start
        // variant, so an OTP/sign-in link is never mistaken for a greeting.
        await sendCivicReportEntry(message.chat.id);
      }
    }
  } catch (error) {
    console.error("Telegram webhook processing failed:", error);
  }

  return new Response("OK", { status: 200 });
}
