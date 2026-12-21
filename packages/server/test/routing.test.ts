import { describe, expect, it, vi } from 'vitest';
import { decide } from '../src/routing/decide';
import type { MatchResult } from '../src/kb/matcher';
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

function matchFnWithScore(score: number, entry = fakeEntry()) {
  return async (): Promise<MatchResult[]> => [{ entry, score }];
}

/**
 * Hermetic stand-in for generateAnswer — returns the raw KB entry text
 * unchanged (matching pre-Groq behavior) without touching Supabase/Groq, so
 * these tests stay fast/deterministic regardless of what's in the
 * environment. Used explicitly rather than relying on the real
 * generateAnswer's built-in fallback-on-missing-credentials behavior.
 * Accepts (and ignores) the options param decide() now passes.
 */
async function noOpGenerateAnswerFn(_userQuestion: string, entry: KBEntryWithEmbedding) {
  return { text: entry.answerMarkdown, source: 'kb_raw' as const };
}

const baseRequest = (message: string, consecutiveOutOfScopeCount = 0) => ({
  sessionId: 'test-session',
  message,
  context: { consecutiveOutOfScopeCount },
});

describe('decide — routing decision tree', () => {
  it('routes "help" to scenario=help without touching the OOS counter', async () => {
    const res = await decide(baseRequest('help', 1), { matchFn: matchFnWithScore(0) });
    expect(res.scenario).toBe('help');
    expect(res.scopeCard).toBeDefined();
    expect(res.newConsecutiveOutOfScopeCount).toBe(1);
  });

  it('routes "/help" the same as "help"', async () => {
    const res = await decide(baseRequest('/help', 0), { matchFn: matchFnWithScore(0) });
    expect(res.scenario).toBe('help');
  });

  it('high score + informational phrasing -> direct_answer, resets counter', async () => {
    const res = await decide(baseRequest('How do I book a facility?', 1), {
      matchFn: matchFnWithScore(0.9),
      generateAnswerFn: noOpGenerateAnswerFn,
    });
    expect(res.scenario).toBe('direct_answer');
    expect(res.answer?.question).toBe('How do I book a facility?');
    expect(res.newConsecutiveOutOfScopeCount).toBe(0);
  });

  it('high score + actionable phrasing -> actionable_redirect via keyword map, resets counter', async () => {
    // Uses an amenity outside the deterministic amenity-booking list (see the
    // "decide — amenity booking requests" suite below) so this still exercises
    // the generic embedding + keyword-map redirect path.
    const res = await decide(baseRequest('Book me a meeting room?', 1), {
      matchFn: matchFnWithScore(0.9),
    });
    expect(res.scenario).toBe('actionable_redirect');
    expect(res.redirect?.message).toMatch(/booking/i);
    expect(res.newConsecutiveOutOfScopeCount).toBe(0);
  });

  it('medium score -> closest_answer, counter untouched (unresolved until confirmed/rejected)', async () => {
    const res = await decide(baseRequest('pre-approve a visitor', 1), {
      matchFn: matchFnWithScore(0.6, fakeEntry({ id: 'x', question: 'How do I pre-approve a guest?' })),
      generateAnswerFn: noOpGenerateAnswerFn,
    });
    expect(res.scenario).toBe('closest_answer');
    expect(res.answer?.question).toBe('How do I pre-approve a guest?');
    expect(res.newConsecutiveOutOfScopeCount).toBe(1);
  });

  it('score between lowConfidenceFloor and mediumConfidence -> closest_answer (widened best-effort band)', async () => {
    const res = await decide(baseRequest('vague phrasing of an in-scope question', 0), {
      matchFn: matchFnWithScore(0.45, fakeEntry({ id: 'y', question: 'How do I book a facility?' })),
      generateAnswerFn: noOpGenerateAnswerFn,
    });
    expect(res.scenario).toBe('closest_answer');
    expect(res.answer?.question).toBe('How do I book a facility?');
    expect(res.newConsecutiveOutOfScopeCount).toBe(0);
  });

  it('closest_answer -> is never cacheable (regression guard for the stale-hedge bug)', async () => {
    const generateAnswerFn = vi.fn().mockResolvedValue({ text: 'answer', source: 'groq_generated' as const });
    await decide(baseRequest('pre-approve a visitor', 0), {
      matchFn: matchFnWithScore(0.6, fakeEntry({ id: 'x' })),
      generateAnswerFn,
    });
    expect(generateAnswerFn).toHaveBeenCalledWith(
      'pre-approve a visitor',
      expect.objectContaining({ id: 'x' }),
      expect.objectContaining({ cacheable: false }),
    );
  });

  it('direct_answer -> is cacheable', async () => {
    const generateAnswerFn = vi.fn().mockResolvedValue({ text: 'answer', source: 'groq_generated' as const });
    await decide(baseRequest('How do I book a facility?', 0), {
      matchFn: matchFnWithScore(0.9),
      generateAnswerFn,
    });
    expect(generateAnswerFn).toHaveBeenCalledWith(
      expect.any(String),
      expect.anything(),
      expect.objectContaining({ cacheable: true }),
    );
  });

  it('closest_answer follow-up on the SAME entry as a prior closest_answer -> elaborates directly and resolves the streak', async () => {
    const generateAnswerFn = vi.fn().mockResolvedValue({ text: 'the concrete steps', source: 'groq_generated' as const });
    const res = await decide(
      {
        sessionId: 'test-session',
        message: 'how can I update the complaint',
        context: { consecutiveOutOfScopeCount: 1, lastScenarioWasClosestAnswer: true, lastMatchedEntryId: 'complaint-entry' },
      },
      { matchFn: matchFnWithScore(0.6, fakeEntry({ id: 'complaint-entry' })), generateAnswerFn },
    );

    expect(res.scenario).toBe('closest_answer');
    expect(res.answer?.answerMarkdown).toBe('the concrete steps');
    // Resolved via elaboration, not left as an unresolved guess.
    expect(res.newConsecutiveOutOfScopeCount).toBe(0);
    expect(generateAnswerFn).toHaveBeenCalledWith(
      'how can I update the complaint',
      expect.objectContaining({ id: 'complaint-entry' }),
      expect.objectContaining({ cacheable: false, isFollowUpElaboration: true }),
    );
  });

  it('closest_answer matching a DIFFERENT entry than the prior closest_answer -> no elaboration, counter stays unresolved', async () => {
    const generateAnswerFn = vi.fn().mockResolvedValue({ text: 'a different hedge', source: 'groq_generated' as const });
    const res = await decide(
      {
        sessionId: 'test-session',
        message: 'how do I book the gym',
        context: { consecutiveOutOfScopeCount: 1, lastScenarioWasClosestAnswer: true, lastMatchedEntryId: 'complaint-entry' },
      },
      { matchFn: matchFnWithScore(0.6, fakeEntry({ id: 'facility-entry' })), generateAnswerFn },
    );

    expect(res.scenario).toBe('closest_answer');
    expect(res.newConsecutiveOutOfScopeCount).toBe(1);
    expect(generateAnswerFn).toHaveBeenCalledWith(
      'how do I book the gym',
      expect.objectContaining({ id: 'facility-entry' }),
      expect.objectContaining({ cacheable: false, isFollowUpElaboration: false }),
    );
  });

  it('closest_answer with no lastScenarioWasClosestAnswer context -> no elaboration even if the entry happens to match', async () => {
    const generateAnswerFn = vi.fn().mockResolvedValue({ text: 'hedge', source: 'groq_generated' as const });
    const res = await decide(baseRequest('pre-approve a visitor', 0), {
      matchFn: matchFnWithScore(0.6, fakeEntry({ id: 'complaint-entry' })),
      generateAnswerFn,
    });
    expect(res.newConsecutiveOutOfScopeCount).toBe(0);
    expect(generateAnswerFn).toHaveBeenCalledWith(
      expect.any(String),
      expect.anything(),
      expect.objectContaining({ isFollowUpElaboration: false }),
    );
  });

  it('low score + no keyword match -> out_of_scope, increments counter (first miss)', async () => {
    const res = await decide(baseRequest('Show me nearest coffee shop?', 0), {
      matchFn: matchFnWithScore(0.2),
    });
    expect(res.scenario).toBe('out_of_scope');
    expect(res.newConsecutiveOutOfScopeCount).toBe(1);
  });

  it('low embedding score but keyword match -> actionable_redirect, not closest_answer (floor 0.4 > 0.3, no regression)', async () => {
    // Uses an amenity outside the deterministic amenity-booking list (see the
    // "decide — amenity booking requests" suite below) so this still exercises
    // the generic embedding + keyword-map redirect path.
    const res = await decide(baseRequest('Book me a slot for the meeting room?', 0), {
      matchFn: matchFnWithScore(0.3), // below lowConfidenceFloor, mirrors the real measured score
    });
    expect(res.scenario).toBe('actionable_redirect');
    expect(res.redirect?.deepLink).toBe('anacity://facilities');
    expect(res.newConsecutiveOutOfScopeCount).toBe(0);
  });

  it('negative feedback after a closest_answer short-circuits to fallback without calling the matcher', async () => {
    const matchFn = async (): Promise<MatchResult[]> => {
      throw new Error('matcher should not be called when the negative-feedback short-circuit applies');
    };
    const res = await decide(
      { sessionId: 'test-session', message: "that's wrong", context: { consecutiveOutOfScopeCount: 0, lastScenarioWasClosestAnswer: true } },
      { matchFn },
    );
    expect(res.scenario).toBe('fallback');
    expect(res.fallback?.callNumber).toBe('+918088611229');
    expect(res.newConsecutiveOutOfScopeCount).toBe(0);
  });

  it('negative-feedback keywords are ignored when the prior turn was not a closest_answer', async () => {
    const res = await decide(
      { sessionId: 'test-session', message: "that's wrong", context: { consecutiveOutOfScopeCount: 0, lastScenarioWasClosestAnswer: false } },
      { matchFn: matchFnWithScore(0.2) },
    );
    expect(res.scenario).not.toBe('fallback');
  });

  it('2nd consecutive out_of_scope -> fallback with hours + callNumber, counter resets to 0', async () => {
    const res = await decide(baseRequest('Show me nearest coffee shop?', 1), {
      matchFn: matchFnWithScore(0.2),
    });
    expect(res.scenario).toBe('fallback');
    expect(res.fallback?.callNumber).toBe('+918088611229');
    expect(res.fallback?.hours.length).toBeGreaterThan(0);
    expect(res.newConsecutiveOutOfScopeCount).toBe(0);
  });

  it('3rd turn after a fallback starts fresh (counter was reset, not fallback-looping)', async () => {
    const first = await decide(baseRequest('unrelated one', 1), { matchFn: matchFnWithScore(0.2) });
    expect(first.scenario).toBe('fallback');
    const second = await decide(baseRequest('unrelated two', first.newConsecutiveOutOfScopeCount), {
      matchFn: matchFnWithScore(0.2),
    });
    expect(second.scenario).toBe('out_of_scope');
    expect(second.newConsecutiveOutOfScopeCount).toBe(1);
  });

  it('every response includes a latencyMs number', async () => {
    const res = await decide(baseRequest('How do I add a vehicle?', 0), {
      matchFn: matchFnWithScore(0.95),
      generateAnswerFn: noOpGenerateAnswerFn,
    });
    expect(typeof res.latencyMs).toBe('number');
  });
});

describe('decide — amenity booking requests', () => {
  const matchFnThatShouldNotBeCalled = async (): Promise<MatchResult[]> => {
    throw new Error('matcher should not be called for a deterministic amenity-booking match');
  };

  it.each([
    'Book me badminton',
    'Book swimming pool',
    'Can you book cricket',
    'Can you book me table tennis',
    'Please book tennis court for me',
  ])('routes "%s" to actionable_redirect with the templated amenity message, without calling the matcher', async (message) => {
    const res = await decide(baseRequest(message, 1), { matchFn: matchFnThatShouldNotBeCalled });
    expect(res.scenario).toBe('actionable_redirect');
    expect(res.redirect?.deepLink).toBe('anacity://facilities');
    expect(res.newConsecutiveOutOfScopeCount).toBe(0);
  });

  it('fills the exact amenity name into both slots of the message template', async () => {
    const res = await decide(baseRequest('Book me the gym', 0), { matchFn: matchFnThatShouldNotBeCalled });
    expect(res.redirect?.message).toBe(
      'To book gym, head to amenities listing page from quick actions. Choose gym and book your slot.',
    );
  });

  it('does not short-circuit a booking request for an amenity outside the known list', async () => {
    const res = await decide(baseRequest('Book me a spa appointment', 0), {
      matchFn: matchFnWithScore(0.2),
    });
    expect(res.scenario).not.toBe('actionable_redirect');
  });
});

describe('decide — clarification within the closest_answer band (fresh ambiguous matches)', () => {
  function matchFnWithResults(results: MatchResult[]) {
    return async (): Promise<MatchResult[]> => results;
  }

  it('a fresh closest_answer-band match with a close competitor -> clarification, not a confident wrong guess', async () => {
    const res = await decide(baseRequest('hw to invte a guest', 0), {
      matchFn: matchFnWithResults([
        { entry: fakeEntry({ id: 'guest-move-in', question: 'How do I initiate a guest move-in (short stay)?' }), score: 0.63 },
        { entry: fakeEntry({ id: 'guest-preapprove', question: 'How do I pre-approve a guest?' }), score: 0.6 },
      ]),
    });
    expect(res.scenario).toBe('clarification');
    expect(res.clarification?.options.map((o) => o.matchedEntryId)).toEqual(['guest-move-in', 'guest-preapprove']);
    expect(res.newConsecutiveOutOfScopeCount).toBe(0);
  });

  it('a single isolated closest_answer-band score (no close competitor) -> unchanged closest_answer (regression guard)', async () => {
    const res = await decide(baseRequest('pre-approve a visitor', 0), {
      matchFn: matchFnWithResults([
        { entry: fakeEntry({ id: 'guest-preapprove', question: 'How do I pre-approve a guest?' }), score: 0.63 },
        { entry: fakeEntry({ id: 'unrelated', question: 'How do I add a vehicle?' }), score: 0.1 },
      ]),
      generateAnswerFn: noOpGenerateAnswerFn,
    });
    expect(res.scenario).toBe('closest_answer');
    expect(res.answer?.question).toBe('How do I pre-approve a guest?');
  });

  it('an active follow-up-elaboration turn takes priority even when the matcher also returns a close competitor', async () => {
    const generateAnswerFn = vi.fn().mockResolvedValue({ text: 'the concrete steps', source: 'groq_generated' as const });
    const res = await decide(
      {
        sessionId: 'test-session',
        message: 'what about the deposit',
        context: { consecutiveOutOfScopeCount: 1, lastScenarioWasClosestAnswer: true, lastMatchedEntryId: 'guest-preapprove' },
      },
      {
        matchFn: matchFnWithResults([
          { entry: fakeEntry({ id: 'guest-preapprove', question: 'How do I pre-approve a guest?' }), score: 0.63 },
          { entry: fakeEntry({ id: 'guest-move-in', question: 'How do I initiate a guest move-in (short stay)?' }), score: 0.6 },
        ]),
        generateAnswerFn,
      },
    );
    expect(res.scenario).toBe('closest_answer');
    expect(res.newConsecutiveOutOfScopeCount).toBe(0);
    expect(generateAnswerFn).toHaveBeenCalledWith(
      'what about the deposit',
      expect.objectContaining({ id: 'guest-preapprove' }),
      expect.objectContaining({ isFollowUpElaboration: true }),
    );
  });
});

describe('decide — clarification (ambiguous below-floor toss-ups)', () => {
  function matchFnWithResults(results: MatchResult[]) {
    return async (): Promise<MatchResult[]> => results;
  }

  it('offers clarification when 2+ candidates score above the floor and close together', async () => {
    const res = await decide(baseRequest('something about my situation', 0), {
      matchFn: matchFnWithResults([
        { entry: fakeEntry({ id: 'a', question: 'How do I create a service request complaint?' }), score: 0.36 },
        { entry: fakeEntry({ id: 'b', question: 'How do I view closed complaints?' }), score: 0.32 },
        { entry: fakeEntry({ id: 'c', question: 'How do I add a vehicle?' }), score: 0.1 },
      ]),
    });

    expect(res.scenario).toBe('clarification');
    expect(res.clarification?.options).toHaveLength(2);
    expect(res.clarification?.options.map((o) => o.matchedEntryId)).toEqual(['a', 'b']);
    // Unresolved until the user picks one — same semantics as closest_answer.
    expect(res.newConsecutiveOutOfScopeCount).toBe(0);
  });

  it('caps the number of options at maxOptions (3)', async () => {
    const res = await decide(baseRequest('something about my situation', 0), {
      matchFn: matchFnWithResults([
        { entry: fakeEntry({ id: 'a' }), score: 0.35 },
        { entry: fakeEntry({ id: 'b' }), score: 0.34 },
        { entry: fakeEntry({ id: 'c' }), score: 0.33 },
        { entry: fakeEntry({ id: 'd' }), score: 0.32 },
      ]),
    });
    expect(res.clarification?.options).toHaveLength(3);
  });

  it('does NOT offer clarification for a single isolated low-scoring guess (no close second candidate) — falls through to out_of_scope', async () => {
    const res = await decide(baseRequest('something vague', 0), {
      matchFn: matchFnWithResults([
        { entry: fakeEntry({ id: 'a' }), score: 0.35 },
        { entry: fakeEntry({ id: 'b' }), score: 0.05 }, // nowhere close to the top score
      ]),
    });
    expect(res.scenario).toBe('out_of_scope');
  });

  it('does NOT offer clarification when the top score is below the clarification floor — genuinely unrelated stays out_of_scope/fallback', async () => {
    const res = await decide(baseRequest('nearest coffee shop', 1), {
      matchFn: matchFnWithResults([
        { entry: fakeEntry({ id: 'a' }), score: 0.29 },
        { entry: fakeEntry({ id: 'b' }), score: 0.28 },
      ]),
    });
    // Close together, but both below scoreFloor (0.3) — matches the measured
    // unrelated-query cluster, so this must NOT be treated as a toss-up.
    expect(res.scenario).not.toBe('clarification');
    expect(res.scenario).toBe('fallback'); // 2nd consecutive miss, per existing counter logic
  });

  it('clarification can preempt even the 2-miss fallback/call-CTA when a genuine toss-up exists', async () => {
    const res = await decide(baseRequest('something about my situation', 1), {
      matchFn: matchFnWithResults([
        { entry: fakeEntry({ id: 'a' }), score: 0.36 },
        { entry: fakeEntry({ id: 'b' }), score: 0.32 },
      ]),
    });
    // Would be the 2nd consecutive miss (priorCount=1) — but a real toss-up
    // exists, so we ask instead of giving up.
    expect(res.scenario).toBe('clarification');
  });

  it('keyword-intent match still takes priority over clarification', async () => {
    // "meeting room" is deliberately outside the deterministic amenity-booking
    // list (see the amenity-booking describe block above), so this reaches
    // the embedding-match + keyword-intent path rather than short-circuiting
    // before the matcher even runs.
    const res = await decide(baseRequest('Book me a slot for the meeting room?', 0), {
      matchFn: matchFnWithResults([
        { entry: fakeEntry({ id: 'a' }), score: 0.36 },
        { entry: fakeEntry({ id: 'b' }), score: 0.32 },
      ]),
    });
    expect(res.scenario).toBe('actionable_redirect');
  });
});
