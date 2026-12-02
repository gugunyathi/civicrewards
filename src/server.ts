import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";
import { handleTelegramWebhook, ensureEscalateEntriesPinned } from "./lib/telegramWebhookHandler";
import { handleMojaMagicLinkRequest } from "./lib/mojaMagicLinkHandler";

// Intercepted before TanStack Start's own router sees it: this version of
// @tanstack/react-start (1.168.32) has no file-based server-route/API-route
// mechanism (no createServerFileRoute, no route.methods()), and
// createServerFn is an RPC channel for this app's own client code, not a
// generic HTTP endpoint an external service like Telegram can POST to.
// src/server.ts's fetch() is the one place confirmed to see every raw
// request, so a raw external webhook is handled directly here instead.
const TELEGRAM_WEBHOOK_PATH = "/api/telegram-webhook";
const MOJA_MAGIC_LINK_PATH = "/api/moja-magic-link";
const ENSURE_ESCALATE_PINS_PATH = "/api/ensure-escalate-pins";

// Vercel Cron hits this directly (see vercel.json's "crons" entry) — no
// human or external party ever calls it. Vercel automatically attaches
// `Authorization: Bearer $CRON_SECRET` to its own cron requests once
// CRON_SECRET is set as an env var (documented Vercel behaviour), so
// checking it here is enough to reject anyone else; no separate webhook
// signature scheme needed for an endpoint with no external caller.
async function handleEnsureEscalatePinsCron(request: Request): Promise<Response> {
  const secret = process.env["CRON_SECRET"];
  const provided = request.headers.get("authorization");
  if (!secret || provided !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  try {
    const result = await ensureEscalateEntriesPinned();
    return new Response(JSON.stringify({ ok: true, ...result }), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  } catch (error) {
    console.error("ensure-escalate-pins cron failed:", error);
    return new Response(JSON.stringify({ ok: false }), {
      status: 500,
      headers: { "content-type": "application/json" },
    });
  }
}

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    const url = new URL(request.url);
    if (url.pathname === TELEGRAM_WEBHOOK_PATH) {
      return handleTelegramWebhook(request);
    }
    if (url.pathname === MOJA_MAGIC_LINK_PATH) {
      return handleMojaMagicLinkRequest(request);
    }
    if (url.pathname === ENSURE_ESCALATE_PINS_PATH) {
      return handleEnsureEscalatePinsCron(request);
    }

    try {
      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      return await normalizeCatastrophicSsrResponse(response);
    } catch (error) {
      console.error(error);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
  },
};
