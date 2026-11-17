import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";
import { handleTelegramWebhook, handleTelegramDebug } from "./lib/telegramWebhookHandler";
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
const TELEGRAM_DEBUG_PATH = "/api/telegram-debug";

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
    if (url.pathname === TELEGRAM_DEBUG_PATH) {
      return handleTelegramDebug();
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
