import { describe, expect, it } from 'vitest';
import { pickSuggestMatch } from '../src/routing/suggestHeuristic';
import type { MatchResult } from '../src/kb/matcher';
import type { KBEntryWithEmbedding } from '@ask-saathi/shared-types';
import type { Thresholds } from '../src/config/loadConfig';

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

const thresholds: Thresholds = { highConfidence: 0.72, mediumConfidence: 0.5, lowConfidenceFloor: 0.4 };

describe('pickSuggestMatch', () => {
  it('returns null when there are no results', () => {
    expect(pickSuggestMatch([], thresholds)).toBeNull();
  });

  it('returns null when the top score is below mediumConfidence', () => {
    const results: MatchResult[] = [{ entry: fakeEntry(), score: 0.45 }];
    expect(pickSuggestMatch(results, thresholds)).toBeNull();
  });

  it('returns the top match when it clearly beats mediumConfidence with no close competitor', () => {
    const results: MatchResult[] = [
      { entry: fakeEntry({ id: 'a', question: 'How do I book a facility?' }), score: 0.9 },
      { entry: fakeEntry({ id: 'b' }), score: 0.1 },
    ];
    expect(pickSuggestMatch(results, thresholds)).toEqual({
      question: 'How do I book a facility?',
      matchedEntryId: 'a',
      score: 0.9,
    });
  });

  it('suppresses the suggestion (returns null) when there is a close ambiguous competitor, even above mediumConfidence', () => {
    const results: MatchResult[] = [
      { entry: fakeEntry({ id: 'guest-move-in', question: 'How do I initiate a guest move-in (short stay)?' }), score: 0.63 },
      { entry: fakeEntry({ id: 'guest-preapprove', question: 'How do I pre-approve a guest?' }), score: 0.6 },
    ];
    expect(pickSuggestMatch(results, thresholds)).toBeNull();
  });
});
