import { describe, expect, it } from 'vitest';
import { classifyPhrasing } from '../src/routing/phrasingHeuristic';

describe('classifyPhrasing', () => {
  it('classifies "how do I" questions as informational', () => {
    expect(classifyPhrasing('How do I add a vehicle?')).toBe('informational');
    expect(classifyPhrasing('how can i book a facility')).toBe('informational');
  });

  it('classifies imperative/transactional requests as actionable', () => {
    expect(classifyPhrasing('Book me a slot for swimming pool?')).toBe('actionable');
    expect(classifyPhrasing('Raise a request for me')).toBe('actionable');
    expect(classifyPhrasing('Add a vehicle for me')).toBe('actionable');
    expect(classifyPhrasing('Pay my dues')).toBe('actionable');
  });

  it('defaults to informational when neither pattern matches', () => {
    expect(classifyPhrasing('vehicle parking sticker')).toBe('informational');
  });

  it('classifies "what is" / "where do I" as informational', () => {
    expect(classifyPhrasing('What is the move-in process?')).toBe('informational');
    expect(classifyPhrasing('Where do I view my invoices?')).toBe('informational');
  });
});
