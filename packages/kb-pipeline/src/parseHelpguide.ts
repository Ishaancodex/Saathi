import { readFileSync } from 'node:fs';
import type { KBEntry } from '@ask-saathi/shared-types';

const SECTION_SPLIT_RE = /\n(?=## )/g;
const SOURCE_LINE_RE = /^_Source:\s*(.+?)_\s*$/m;
const QA_SPLIT_RE = /\n(?=### Q:)/;
const QA_HEADER_RE = /^### Q:\s*(.+?)\s*\n\*\*A:\*\*[ \t]*\n?([\s\S]*)$/;

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

function stripTrailingRule(text: string): string {
  return text.replace(/\n+---\s*$/m, '').trim();
}

/**
 * Parses helpguide.md's `## Section` / `### Q:` / `**A:**` structure into
 * flat KBEntry records. Answer markdown (numbered steps, Note: lines) is
 * preserved verbatim since v1.0 fetches answers as-is, never paraphrases them.
 */
export function parseHelpguideContent(markdown: string): KBEntry[] {
  const entries: KBEntry[] = [];

  const sections = markdown.split(SECTION_SPLIT_RE).filter((s) => s.startsWith('## '));

  for (const sectionBlock of sections) {
    const headingMatch = sectionBlock.match(/^## (.+?)\s*\n/);
    if (!headingMatch) continue;
    const sectionTitle = headingMatch[1]!.trim();
    if (sectionTitle.toLowerCase() === 'table of contents') continue;

    const sourceMatch = sectionBlock.match(SOURCE_LINE_RE);
    const source = sourceMatch ? sourceMatch[1]!.trim() : '';

    const qaBlocks = sectionBlock.split(QA_SPLIT_RE).filter((b) => b.startsWith('### Q:'));
    for (const block of qaBlocks) {
      const match = block.match(QA_HEADER_RE);
      if (!match) continue;
      const question = match[1]!.trim();
      const answerMarkdown = stripTrailingRule(match[2]!);
      if (!question || !answerMarkdown) continue;

      entries.push({
        id: slugify(`${sectionTitle}-${question}`),
        section: sectionTitle,
        question,
        answerMarkdown,
        source,
      });
    }
  }

  return entries;
}

export function parseHelpguideFile(filePath: string): KBEntry[] {
  const markdown = readFileSync(filePath, 'utf-8');
  return parseHelpguideContent(markdown);
}
