import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { buildVocabulary, correctTypos, correctWord, generateCorrectionCandidates, levenshtein } from '../src/kb/typoCorrection';
import type { KBIndex } from '@ask-saathi/shared-types';

const __dirname = dirname(fileURLToPath(import.meta.url));
const realIndex: KBIndex = JSON.parse(readFileSync(resolve(__dirname, '../src/kb/index.json'), 'utf-8'));
const realVocabulary = buildVocabulary(realIndex);

const fixtureIndex: KBIndex = {
  generatedAt: '2024-01-01T00:00:00.000Z',
  model: 'fixture',
  entries: [
    { id: 'vehicle', section: 'Resident App', question: 'How do I add a vehicle?', answerMarkdown: '...', source: 'fixture', embedding: [] },
    { id: 'facility', section: 'Facility Booking Module', question: 'How do I book a facility?', answerMarkdown: '...', source: 'fixture', embedding: [] },
    { id: 'complaint', section: 'Complaint Box', question: 'How do I create a service request complaint?', answerMarkdown: '...', source: 'fixture', embedding: [] },
    { id: 'gate-pass', section: 'Security', question: 'What is my gate pass?', answerMarkdown: '...', source: 'fixture', embedding: [] },
    { id: 'invoice', section: 'Non-Member Income', question: 'How do I download an invoice?', answerMarkdown: '...', source: 'fixture', embedding: [] },
  ],
};

describe('levenshtein', () => {
  it('is 0 for identical strings', () => {
    expect(levenshtein('vehicle', 'vehicle')).toBe(0);
  });

  it('counts a single substitution as distance 1', () => {
    expect(levenshtein('vehicle', 'vehicte')).toBe(1);
  });

  it('counts a single deletion as distance 1', () => {
    expect(levenshtein('vehicle', 'vehicl')).toBe(1);
  });
});

describe('buildVocabulary', () => {
  it('extracts distinct lowercased words (length >= 3) from every question', () => {
    const vocabulary = buildVocabulary(fixtureIndex);
    expect(vocabulary.has('vehicle')).toBe(true);
    expect(vocabulary.has('facility')).toBe(true);
    expect(vocabulary.has('complaint')).toBe(true);
    // Short/common words below the length-3 cutoff are excluded.
    expect(vocabulary.has('i')).toBe(false);
    expect(vocabulary.has('do')).toBe(false);
  });
});

describe('correctTypos', () => {
  const vocabulary = buildVocabulary(fixtureIndex);

  it('leaves already-correct words untouched', () => {
    expect(correctTypos('how do I book a facility', vocabulary)).toBe('how do I book a facility');
  });

  it('corrects a clear single-character typo against the domain vocabulary', () => {
    expect(correctTypos('how i add a vehcile', vocabulary)).toBe('how i add a vehicle');
  });

  it('corrects a real-world example from the reported bug', () => {
    expect(correctTypos('hw do i bok a facilty', vocabulary)).toContain('facility');
  });

  it('skips stopwords and short words even if they are not in the vocabulary', () => {
    // "the" and "is" are stopwords; neither should be nudged toward some
    // unrelated vocabulary word just because they're short.
    const result = correctTypos('the is book facility', vocabulary);
    expect(result).toContain('the is');
  });

  it('leaves a word unchanged when no vocabulary word is unambiguously close', () => {
    // "banana" is far (distance > tolerance) from every fixture vocabulary word.
    expect(correctTypos('banana', vocabulary)).toBe('banana');
  });

  it('returns the original message unchanged when nothing needed correcting', () => {
    const message = 'how do I add a vehicle';
    expect(correctTypos(message, vocabulary)).toBe(message);
  });

  it('now corrects a 3-letter typo (length threshold lowered from 4 to 3)', () => {
    expect(correctTypos('wht is gate pass', vocabulary)).toBe('what is gate pass');
  });
});

describe('correctWord', () => {
  const vocabulary = buildVocabulary(fixtureIndex);

  it('corrects an unambiguous 3-letter typo', () => {
    expect(correctWord('wht', vocabulary)).toBe('what');
  });

  it('corrects a typo missing one letter of a longer word', () => {
    expect(correctWord('gat', vocabulary)).toBe('gate');
  });

  it('returns undefined for a word already in the vocabulary', () => {
    expect(correctWord('gate', vocabulary)).toBeUndefined();
  });

  it('returns undefined for a stopword', () => {
    expect(correctWord('the', vocabulary)).toBeUndefined();
  });

  it('returns undefined when no candidate is unambiguously close', () => {
    expect(correctWord('banana', vocabulary)).toBeUndefined();
  });

});

describe('correctWord — regression against the real production KB vocabulary', () => {
  it('does NOT correct "invite" to "invoice" — reported bug where a real word (the KB only ever discusses "guests", never "invites" — a vocabulary/synonym gap, not a typo) sat at edit-distance 2 from "invoice" with only a flat +1 margin, and got silently rewritten into an unrelated invoicing answer', () => {
    expect(correctWord('invite', realVocabulary)).toBeUndefined();
  });

  it('does NOT correct "visitor" to anything — same vocabulary-gap risk ("visitor" is distance 3+ from every KB word)', () => {
    expect(correctWord('visitor', realVocabulary)).toBeUndefined();
  });

  it('still corrects "vehcile" -> "vehicle" against the real vocabulary — genuine distance-2 typo with a proportionally wide margin', () => {
    expect(correctWord('vehcile', realVocabulary)).toBe('vehicle');
  });
});

describe('generateCorrectionCandidates', () => {
  const vocabulary = buildVocabulary(fixtureIndex);

  it('returns an empty array when nothing in the message is correctable', () => {
    expect(generateCorrectionCandidates('how do I add a vehicle', vocabulary)).toEqual([]);
  });

  it('returns the combined correction as the first candidate', () => {
    const candidates = generateCorrectionCandidates('wht gat', vocabulary);
    expect(candidates[0]).toBe('what gate');
  });

  it('also returns single-word-corrected variants alongside the combined correction', () => {
    const candidates = generateCorrectionCandidates('wht gat', vocabulary);
    expect(candidates).toContain('what gate'); // combined
    expect(candidates).toContain('what gat'); // only first word corrected
    expect(candidates).toContain('wht gate'); // only second word corrected
    expect(candidates).toHaveLength(3);
  });

  it('deduplicates and excludes the original message when only one word is correctable', () => {
    const candidates = generateCorrectionCandidates('wht is gate pass', vocabulary);
    // Combined and single-word variants collapse to the same string here since
    // only one word ("wht") is correctable — must not appear twice.
    expect(candidates).toEqual(['what is gate pass']);
  });
});
