import { createClient } from "@supabase/supabase-js";

// Server-only. Uses the service-role key, which bypasses RLS entirely —
// never import this file from client code, and never return its client
// instance from a server function (only return the data you've already
// filtered).
export function getSupabaseAdmin() {
  const url = process.env["VITE_SUPABASE_URL"];
  const serviceRoleKey = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  if (!url || !serviceRoleKey) {
    throw new Error("Supabase is not configured on this server");
  }
  return createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

// Public read/insert-only client for tables with explicit `using (true)` /
// `with check (true)` RLS policies (such as the IEC 2026 candidate directory
// and public shadow councillor profiles). Uses service-role when configured,
// and falls back to the public anon key when running in preview without
// server secrets.
const PUBLIC_SUPABASE_URL = "https://egzzgezgpwxgwmuipvmf.supabase.co";
const PUBLIC_SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVnenpnZXpncHd4Z3dtdWlwdm1mIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY1ODg0OTYsImV4cCI6MjA5MjE2NDQ5Nn0.G4-0s9yw5PErRBxX5RIptvUkqD8sQfBfojQNXtqMfuk";

export function getSupabasePublicReader() {
  const url = process.env["VITE_SUPABASE_URL"] ?? PUBLIC_SUPABASE_URL;
  const key =
    process.env["SUPABASE_SERVICE_ROLE_KEY"] ??
    process.env["VITE_SUPABASE_ANON_KEY"] ??
    PUBLIC_SUPABASE_ANON_KEY;
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
