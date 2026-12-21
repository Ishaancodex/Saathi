import type { FaqRow } from '@ask-saathi/shared-types';
import { getSupabaseClient } from '../db/supabaseClient.js';
import { getEntryById } from '../kb/matcher.js';

interface VFaqRow {
  bucket_key: string;
  bucket_type: 'matched' | 'unmatched';
  matched_entry_id: string | null;
  total_frequency: number;
  satisfied_count: number;
  dissatisfied_count: number;
  inferred_dissatisfied_count: number;
  last_asked_at: string;
  sample_query_text: string;
}

/**
 * Reads the v_faq view (see supabase/migrations/0001_init.sql) and resolves
 * matched rows' canonical question/section from the already-loaded local KB
 * index — KB text is never duplicated into Postgres, only the entry id is
 * stored there.
 */
export async function getFaqLeaderboard(limit = 50): Promise<FaqRow[]> {
  const { data, error } = await getSupabaseClient()
    .from('v_faq')
    .select('*')
    .order('total_frequency', { ascending: false })
    .limit(limit);
  if (error) throw error;

  return ((data ?? []) as VFaqRow[]).map((row) => {
    const entry = row.matched_entry_id ? getEntryById(row.matched_entry_id) : undefined;
    return {
      bucketKey: row.bucket_key,
      bucketType: row.bucket_type,
      matchedEntryId: row.matched_entry_id,
      question: entry?.question ?? row.sample_query_text,
      section: entry?.section,
      totalFrequency: row.total_frequency,
      satisfiedCount: row.satisfied_count,
      dissatisfiedCount: row.dissatisfied_count,
      inferredDissatisfiedCount: row.inferred_dissatisfied_count,
      lastAskedAt: row.last_asked_at,
    };
  });
}
