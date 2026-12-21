import { describe, expect, it, vi } from 'vitest';
import { generateAnswer } from '../src/routing/generateAnswer';
import type { KBEntryWithEmbedding } from '@ask-saathi/shared-types';

function fakeEntry(overrides: Partial<KBEntryWithEmbedding> = {}): KBEntryWithEmbedding {
  return {
    id: 'facility-booking-module-how-do-i-book-a-facility',
    section: 'Facility Booking Module',
    question: 'How do I book a facility?',
    answerMarkdown: '1. Open the app.\n2. Tap Facilities.',
    source: 'helpguide/FACILITY BOOKING MODULE',
    embedding: [],
    ...overrides,
  };
}

describe('generateAnswer — cacheable: true (direct_answer)', () => {
  it('cache hit: returns the cached text, records the hit, never calls Groq', async () => {
    const getCachedResponseFn = vi.fn().mockResolvedValue({ generatedResponse: 'Cached answer text', model: 'test-model' });
    const recordCacheHitFn = vi.fn().mockResolvedValue(undefined);
    const callGroqFn = vi.fn();
    const upsertCachedResponseFn = vi.fn();

    const entry = fakeEntry();
    const result = await generateAnswer(
      'how do i book a facility',
      entry,
      { cacheable: true },
      { getCachedResponseFn, recordCacheHitFn, callGroqFn, upsertCachedResponseFn },
    );

    expect(result).toEqual({ text: 'Cached answer text', source: 'cache_hit' });
    expect(recordCacheHitFn).toHaveBeenCalledWith(entry.id);
    expect(callGroqFn).not.toHaveBeenCalled();
    expect(upsertCachedResponseFn).not.toHaveBeenCalled();
  });

  it('cache miss: calls Groq, writes the cache, returns the generated text', async () => {
    const getCachedResponseFn = vi.fn().mockResolvedValue(null);
    const callGroqFn = vi.fn().mockResolvedValue('Freshly generated answer');
    const upsertCachedResponseFn = vi.fn().mockResolvedValue(undefined);
    const recordCacheHitFn = vi.fn();

    const entry = fakeEntry();
    const result = await generateAnswer(
      'how do i book a facility',
      entry,
      { cacheable: true },
      { getCachedResponseFn, callGroqFn, upsertCachedResponseFn, recordCacheHitFn },
    );

    expect(result).toEqual({ text: 'Freshly generated answer', source: 'groq_generated' });
    expect(callGroqFn).toHaveBeenCalledTimes(1);
    expect(upsertCachedResponseFn).toHaveBeenCalledWith(entry.id, 'Freshly generated answer', expect.any(String));
    expect(recordCacheHitFn).not.toHaveBeenCalled();
  });

  it('Groq throws: falls back to the raw KB markdown, never writes the cache', async () => {
    const getCachedResponseFn = vi.fn().mockResolvedValue(null);
    const callGroqFn = vi.fn().mockRejectedValue(new Error('Groq API unavailable'));
    const upsertCachedResponseFn = vi.fn();

    const entry = fakeEntry({ answerMarkdown: 'Raw KB markdown text' });
    const result = await generateAnswer(
      'how do i book a facility',
      entry,
      { cacheable: true },
      { getCachedResponseFn, callGroqFn, upsertCachedResponseFn },
    );

    expect(result).toEqual({ text: 'Raw KB markdown text', source: 'kb_raw_fallback' });
    expect(upsertCachedResponseFn).not.toHaveBeenCalled();
  });

  it('cache lookup throws (e.g. Supabase down): still attempts Groq rather than failing outright', async () => {
    const getCachedResponseFn = vi.fn().mockRejectedValue(new Error('Supabase unreachable'));
    const callGroqFn = vi.fn().mockResolvedValue('Generated despite cache outage');
    const upsertCachedResponseFn = vi.fn().mockResolvedValue(undefined);

    const entry = fakeEntry();
    const result = await generateAnswer(
      'how do i book a facility',
      entry,
      { cacheable: true },
      { getCachedResponseFn, callGroqFn, upsertCachedResponseFn },
    );

    expect(result).toEqual({ text: 'Generated despite cache outage', source: 'groq_generated' });
    expect(callGroqFn).toHaveBeenCalledTimes(1);
  });

  it('a failed hit-count bump does not prevent returning the cached answer', async () => {
    const getCachedResponseFn = vi.fn().mockResolvedValue({ generatedResponse: 'Cached text', model: 'test-model' });
    const recordCacheHitFn = vi.fn().mockRejectedValue(new Error('increment RPC failed'));
    const callGroqFn = vi.fn();

    const result = await generateAnswer(
      'question',
      fakeEntry(),
      { cacheable: true },
      { getCachedResponseFn, recordCacheHitFn, callGroqFn },
    );

    expect(result).toEqual({ text: 'Cached text', source: 'cache_hit' });
    expect(callGroqFn).not.toHaveBeenCalled();
  });

  it('a failed cache write does not prevent returning the freshly generated answer', async () => {
    const getCachedResponseFn = vi.fn().mockResolvedValue(null);
    const callGroqFn = vi.fn().mockResolvedValue('Generated text');
    const upsertCachedResponseFn = vi.fn().mockRejectedValue(new Error('cache write failed'));

    const result = await generateAnswer(
      'question',
      fakeEntry(),
      { cacheable: true },
      { getCachedResponseFn, callGroqFn, upsertCachedResponseFn },
    );

    expect(result).toEqual({ text: 'Generated text', source: 'groq_generated' });
  });

  it.each([
    "The reference content doesn't specifically address how to re-open a complaint, but mentions...",
    'This does not specifically address that question.',
    "Unfortunately the content doesn't mention anything about that.",
    'The reference material does not cover this topic.',
    "The reference content doesn't actually address how to pay for a facility. It only explains how to book one.",
    "This really doesn't cover that topic.",
    "That isn't actually addressed in the reference content.",
  ])(
    'a hedge-like Groq response (%s) is never cached even though the tier says cacheable — this is the exact bug that shipped a stale hedge forever',
    async (hedgeText) => {
      const getCachedResponseFn = vi.fn().mockResolvedValue(null);
      const callGroqFn = vi.fn().mockResolvedValue(hedgeText);
      const upsertCachedResponseFn = vi.fn();

      const result = await generateAnswer(
        'how to re-open a complaint',
        fakeEntry(),
        { cacheable: true },
        { getCachedResponseFn, callGroqFn, upsertCachedResponseFn },
      );

      expect(result).toEqual({ text: hedgeText, source: 'groq_generated' });
      expect(upsertCachedResponseFn).not.toHaveBeenCalled();
    },
  );

  it('a confident, non-hedging response at cacheable:true is still cached as before', async () => {
    const getCachedResponseFn = vi.fn().mockResolvedValue(null);
    const callGroqFn = vi.fn().mockResolvedValue('Here are the concrete steps: 1. Do X. 2. Do Y.');
    const upsertCachedResponseFn = vi.fn().mockResolvedValue(undefined);

    const entry = fakeEntry();
    await generateAnswer('how do I book a facility', entry, { cacheable: true }, { getCachedResponseFn, callGroqFn, upsertCachedResponseFn });

    expect(upsertCachedResponseFn).toHaveBeenCalledWith(entry.id, 'Here are the concrete steps: 1. Do X. 2. Do Y.', expect.any(String));
  });
});

describe('generateAnswer — cacheable: false (closest_answer)', () => {
  it('never reads or writes the cache, always calls Groq, even when a cache entry would exist', async () => {
    const getCachedResponseFn = vi.fn().mockResolvedValue({ generatedResponse: 'Should never be returned', model: 'test-model' });
    const recordCacheHitFn = vi.fn();
    const callGroqFn = vi.fn().mockResolvedValue('Fresh hedge answer');
    const upsertCachedResponseFn = vi.fn();

    const result = await generateAnswer(
      'how to re-open a complaint',
      fakeEntry(),
      { cacheable: false },
      { getCachedResponseFn, recordCacheHitFn, callGroqFn, upsertCachedResponseFn },
    );

    expect(result).toEqual({ text: 'Fresh hedge answer', source: 'groq_generated' });
    expect(getCachedResponseFn).not.toHaveBeenCalled();
    expect(recordCacheHitFn).not.toHaveBeenCalled();
    expect(upsertCachedResponseFn).not.toHaveBeenCalled();
  });

  it('Groq throws: still falls back to raw KB markdown without touching the cache', async () => {
    const getCachedResponseFn = vi.fn();
    const callGroqFn = vi.fn().mockRejectedValue(new Error('Groq API unavailable'));
    const upsertCachedResponseFn = vi.fn();

    const entry = fakeEntry({ answerMarkdown: 'Raw KB markdown text' });
    const result = await generateAnswer(
      'how to re-open a complaint',
      entry,
      { cacheable: false },
      { getCachedResponseFn, callGroqFn, upsertCachedResponseFn },
    );

    expect(result).toEqual({ text: 'Raw KB markdown text', source: 'kb_raw_fallback' });
    expect(getCachedResponseFn).not.toHaveBeenCalled();
    expect(upsertCachedResponseFn).not.toHaveBeenCalled();
  });
});

describe('generateAnswer — isFollowUpElaboration', () => {
  it('includes the elaboration directive in the Groq user message when true', async () => {
    const callGroqFn = vi.fn().mockResolvedValue('Concrete steps, no hedging');

    await generateAnswer(
      'how can I update the complaint',
      fakeEntry(),
      { cacheable: false, isFollowUpElaboration: true },
      { callGroqFn },
    );

    expect(callGroqFn).toHaveBeenCalledTimes(1);
    const [, userMessage] = callGroqFn.mock.calls[0]!;
    expect(userMessage).toMatch(/follow-up/i);
    expect(userMessage).toMatch(/answer plainly and concretely/i);
  });

  it('omits the elaboration directive when false/absent', async () => {
    const callGroqFn = vi.fn().mockResolvedValue('Hedge answer');

    await generateAnswer('how to re-open a complaint', fakeEntry(), { cacheable: false }, { callGroqFn });

    expect(callGroqFn).toHaveBeenCalledTimes(1);
    const [, userMessage] = callGroqFn.mock.calls[0]!;
    expect(userMessage).not.toMatch(/follow-up/i);
  });
});
