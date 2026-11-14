// One-off script: registers @civicrewardsbot's persistent "Menu" button
// (bottom-left of the chat input, next to the attachment icon) pointing at
// this same site's existing /ReportApp page — Telegram's setChatMenuButton
// Bot API call, scoped globally (no chat_id = default for every user). This
// is separate from the per-message inline "Report a problem" button
// sendCivicReportEntry already sends on /start, /report, or a greeting —
// this is the always-visible entry point for anyone who never types
// anything. Telegram's menu button only supports type "web_app" for a
// clickable link (there's no plain "url" menu-button type); ReportApp.tsx
// doesn't need the Mini-App SDK bridge to render correctly in that webview.
//
// Run manually, not from the webhook (this is a one-time bot-wide config
// change, not a per-message action): node scripts/setup-telegram-menu-button.mjs
// Reads TELEGRAM_BOT_TOKEN and (optionally) CIVIC_REPORT_URL from .env.local.

import { readFileSync } from "node:fs";

function loadEnvLocal() {
  const text = readFileSync(new URL("../.env.local", import.meta.url), "utf8");
  const env = {};
  for (const line of text.split("\n")) {
    const match = line.match(/^([A-Z_][A-Z0-9_]*)=(.*)$/);
    if (match) env[match[1]] = match[2].replace(/^["']|["']$/g, "");
  }
  return env;
}

const env = { ...loadEnvLocal(), ...process.env };
const token = env.TELEGRAM_BOT_TOKEN;
const reportUrl = env.CIVIC_REPORT_URL || "https://civicrewards.co.za/ReportApp";

if (!token) {
  console.error("TELEGRAM_BOT_TOKEN not found in .env.local or environment");
  process.exit(1);
}

const response = await fetch(`https://api.telegram.org/bot${token}/setChatMenuButton`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    menu_button: {
      type: "web_app",
      text: "Report a problem",
      web_app: { url: reportUrl },
    },
  }),
});

const body = await response.json();
if (!response.ok || !body.ok) {
  console.error("setChatMenuButton failed:", body);
  process.exit(1);
}
console.log("Menu button set for @civicrewardsbot ->", reportUrl);
