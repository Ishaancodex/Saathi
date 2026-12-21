import { getSupabaseClient } from './supabaseClient.js';

export interface CachedResponse {
  generatedResponse: string;
  model: string;
}

export async function getCachedResponse(matchedEntryId: string): Promise<CachedResponse | null> {
  const { data, error } = await getSupabaseClient()
    .from('response_cache')
    .select('generated_response, model')
    .eq('matched_entry_id', matchedEntryId)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;
  return { generatedResponse: data.generated_response as string, model: data.model as string };
}

/** Bumps hit_count/last_used_at on a cache hit — separate from the read so a failed bump never blocks serving the cached answer. */
export async function recordCacheHit(matchedEntryId: string): Promise<void> {
  const { error } = await getSupabaseClient().rpc('increment_response_cache_hit', { p_matched_entry_id: matchedEntryId });
  if (error) throw error;
}

/** Writes a freshly-generated response to the cache (cache-miss path, after a real Groq call). */
export async function upsertCachedResponse(matchedEntryId: string, generatedResponse: string, model: string): Promise<void> {
  const { error } = await getSupabaseClient()
    .from('response_cache')
    .upsert(
      {
        matched_entry_id: matchedEntryId,
        generated_response: generatedResponse,
        model,
        last_used_at: new Date().toISOString(),
      },
      { onConflict: 'matched_entry_id' },
    );
  if (error) throw error;
}
