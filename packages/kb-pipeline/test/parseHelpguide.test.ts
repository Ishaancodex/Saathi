import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseHelpguideContent } from '../src/parseHelpguide';

const helpguidePath = resolve(__dirname, '../../../helpguide.md');
const helpguideMarkdown = readFileSync(helpguidePath, 'utf-8');

describe('parseHelpguideContent', () => {
  const entries = parseHelpguideContent(helpguideMarkdown);

  it('parses every Q&A entry from the real helpguide.md (104, verified against grep -c)', () => {
    expect(entries.length).toBe(104);
  });

  it('parses inline-answer entries where **A:** is followed by text on the same line', () => {
    const entry = entries.find(
      (e) =>
        e.question ===
        'What is the one-time admin setup required before residents can raise requests (via the Request Desk)?',
    );
    expect(entry).toBeDefined();
    expect(entry!.answerMarkdown).toMatch(/^On the ANACITY Web Portal/);
  });

  it('skips the Table of Contents section', () => {
    expect(entries.some((e) => e.section.toLowerCase() === 'table of contents')).toBe(false);
  });

  it('every entry has a non-empty id, section, question, answerMarkdown, and source', () => {
    for (const entry of entries) {
      expect(entry.id).toBeTruthy();
      expect(entry.section).toBeTruthy();
      expect(entry.question).toBeTruthy();
      expect(entry.answerMarkdown).toBeTruthy();
      expect(entry.source).toBeTruthy();
    }
  });

  it('parses the "How do I pre-approve a guest?" entry with correct section and verbatim steps', () => {
    const entry = entries.find((e) => e.question === 'How do I pre-approve a guest?');
    expect(entry).toBeDefined();
    expect(entry!.section).toBe('Resident App — How-To Guides');
    expect(entry!.answerMarkdown).toContain('Gate pass OTP');
    expect(entry!.answerMarkdown).toContain('Note:');
  });

  it('parses the "How do I add a vehicle?" entry verbatim including numbered steps', () => {
    const entry = entries.find((e) => e.question === 'How do I add a vehicle?');
    expect(entry).toBeDefined();
    expect(entry!.answerMarkdown).toMatch(/1\. Open the ANACITY app/);
    expect(entry!.answerMarkdown).toMatch(/4\. Tap "Done"\./);
  });

  it('does not bleed content across section boundaries', () => {
    const entry = entries.find((e) => e.question === 'How do I download the output certificate?');
    expect(entry).toBeDefined();
    expect(entry!.section).toBe('Admin — Request Box Module');
    expect(entry!.answerMarkdown).not.toContain('Request Desk / NOC Forms');
  });

  it('produces unique ids for all entries', () => {
    const ids = entries.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
