import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let client: SupabaseClient | null = null;

/**
 * Lazy singleton, server-side only — never import this from browser code.
 * Reads env vars inside the function (not at module scope) so nothing
 * throws at import time before process.loadEnvFile() has run, matching the
 * repo's one existing env-var precedent (process.env.PORT read in main()).
 * No Realtime, no client-side session persistence — this process never
 * needs either, and Realtime's long-lived channel subscriptions have known
 * memory-leak reports in long-running Node servers if left unused.
 */
export function getSupabaseClient(): SupabaseClient {
  if (client) return client;

  const url = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    throw new Error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set to use the Supabase client.');
  }

  client = createClient(url, serviceRoleKey, {
    auth: { persistSession: false },
  });
  return client;
}
