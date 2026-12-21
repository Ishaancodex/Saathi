import { describe, expect, it, vi } from 'vitest';
import { matchQuery } from '../src/kb/matcher';
import type { KBIndex } from '@ask-saathi/shared-types';

// Deterministic fixture — no real model load needed, mirrors 3-dimensional
// toy vectors so cosine-similarity ranking is easy to reason about by hand.
const fixtureIndex: KBIndex = {
  generatedAt: '2024-01-01T00:00:00.000Z',
  model: 'fixture',
  entries: [
    {
      id: 'vehicle',
      section: 'Resident App',
      question: 'How do I add a vehicle?',
      answerMarkdown: '...',
      source: 'fixture',
      embedding: [1, 0, 0],
    },
    {
      id: 'facility',
      section: 'Facility Booking Module',
      question: 'How do I book a facility?',
      answerMarkdown: '...',
      source: 'fixture',
      embedding: [0, 1, 0],
    },
    {
      id: 'payment',
      section: 'Resident App',
      question: 'How do I make an online payment?',
      answerMarkdown: '...',
      source: 'fixture',
      embedding: [0, 0, 1],
    },
  ],
};

function embedFnReturning(vector: number[]) {
  return async () => [vector];
}

describe('matchQuery', () => {
  it('ranks the exact-direction vector as the top match with score 1', async () => {
    const results = await matchQuery('anything', {
      index: fixtureIndex,
      embedFn: embedFnReturning([1, 0, 0]),
    });
    expect(results[0]!.entry.id).toBe('vehicle');
    expect(results[0]!.score).toBeCloseTo(1, 5);
  });

  it('returns all entries sorted best-match-first', async () => {
    const results = await matchQuery('anything', {
      index: fixtureIndex,
      embedFn: embedFnReturning([0, 1, 0]),
    });
    expect(results.map((r) => r.entry.id)).toEqual(['facility', 'vehicle', 'payment']);
  });

  it('gives an orthogonal query a similarity score of 0 against unrelated entries', async () => {
    const results = await matchQuery('anything', {
      index: fixtureIndex,
      embedFn: embedFnReturning([0, 0, 1]),
    });
    const vehicleScore = results.find((r) => r.entry.id === 'vehicle')!.score;
    expect(vehicleScore).toBeCloseTo(0, 5);
  });

  it('handles a blended query vector by ranking the closer entries higher', async () => {
    const results = await matchQuery('anything', {
      index: fixtureIndex,
      embedFn: embedFnReturning([0.9, 0.1, 0]),
    });
    expect(results[0]!.entry.id).toBe('vehicle');
    expect(results[1]!.entry.id).toBe('facility');
  });
});

describe('matchQuery — typo correction fallback', () => {
  /** Unlike embedFnReturning, this maps specific input TEXT to specific vectors, so raw vs. corrected text can score differently. */
  function embedFnMapping(map: Record<string, number[]>, fallback: number[]) {
    return vi.fn(async (texts: string[]) => texts.map((t) => map[t] ?? fallback));
  }

  it('prefers the typo-corrected match when it scores higher than the raw message', async () => {
    const embedFn = embedFnMapping(
      {
        // Uniform/low against every fixture entry (~0.577 each, below
        // highConfidence) — not an exact match for any of them, so the raw
        // pass alone wouldn't short-circuit on a false-confident hit.
        'how i add a vehcile': [0.3, 0.3, 0.3],
        'how i add a vehicle': [1, 0, 0], // corrected — exact match for 'vehicle'
      },
      [0, 0, 1],
    );

    const results = await matchQuery('how i add a vehcile', { index: fixtureIndex, embedFn });

    expect(results[0]!.entry.id).toBe('vehicle');
    expect(results[0]!.score).toBeCloseTo(1, 5);
    expect(embedFn).toHaveBeenCalledTimes(2); // raw, then corrected
  });

  it('keeps the raw match when a typo-corrected variant would score worse', async () => {
    const embedFn = embedFnMapping(
      {
        // Below highConfidence but clearly 'vehicle'-leaning (cosine ~0.65).
        'how i add a vehcile': [0.6, 0.5, 0.5],
        // Uniform/low against every entry (~0.577 top score) — worse than the raw pass above.
        'how i add a vehicle': [0.3, 0.3, 0.3],
      },
      [0, 0, 1],
    );

    const results = await matchQuery('how i add a vehcile', { index: fixtureIndex, embedFn });

    expect(results[0]!.entry.id).toBe('vehicle');
    expect(results[0]!.score).toBeLessThan(0.72); // confirms the raw (not the exact-match) pass was kept
    expect(results[0]!.score).toBeGreaterThan(0.6);
  });

  it('does not attempt a second embed call when the raw match is already confident', async () => {
    const embedFn = embedFnMapping({ 'how do i add a vehicle': [1, 0, 0] }, [0, 0, 1]);

    await matchQuery('how do i add a vehicle', { index: fixtureIndex, embedFn });

    expect(embedFn).toHaveBeenCalledTimes(1);
  });

  it('does not attempt a second embed call when there is nothing to correct', async () => {
    // Equally low (~0.577) against every axis — below highConfidence so
    // correction IS attempted, but none of these words are close enough to
    // any vocabulary word to actually change anything.
    const embedFn = embedFnMapping({}, [1, 1, 1]);

    await matchQuery('completely unrelated gibberish', { index: fixtureIndex, embedFn });

    expect(embedFn).toHaveBeenCalledTimes(1);
  });

  it('recovers a good single-word correction even when the fully-combined correction would score worse', async () => {
    // Two typo'd words ("vehcile" and "facilty") are both individually
    // correctable. The fully-combined correction ("vehicle facility") is
    // deliberately mapped to a bad/uniform score here, simulating a case
    // where bundling both corrections together doesn't help — but
    // correcting ONLY "vehcile" (leaving "facilty" as-is) is an exact match.
    // Only trying the one combined candidate (the old behavior) would have
    // missed this; trying each individual word's correction recovers it.
    const embedFn = embedFnMapping(
      {
        'vehcile facilty': [0.3, 0.3, 0.3], // raw — uniform, below highConfidence
        'vehicle facility': [0.3, 0.3, 0.3], // combined correction — no better than raw
        'vehicle facilty': [1, 0, 0], // only "vehcile" corrected — exact vehicle match
        'vehcile facility': [0.3, 0.3, 0.3], // only "facilty" corrected — no better than raw
      },
      [0, 0, 1],
    );

    const results = await matchQuery('vehcile facilty', { index: fixtureIndex, embedFn });

    expect(results[0]!.entry.id).toBe('vehicle');
    expect(results[0]!.score).toBeCloseTo(1, 5);
  });
});
