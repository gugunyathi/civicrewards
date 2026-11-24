-- Tracks the Telegram message_id of the "Escalate" entry-point message the
-- bot pins into each verified ward group, so a scheduled check can tell
-- whether it's still actually pinned (survived) or needs re-sending —
-- see ensureEscalateEntriesPinned() in telegramWebhookHandler.ts.
--
-- Run once in the Supabase SQL editor for project egzzgezgpwxgwmuipvmf.

alter table ward_telegram_links
  add column if not exists escalate_message_id bigint;
