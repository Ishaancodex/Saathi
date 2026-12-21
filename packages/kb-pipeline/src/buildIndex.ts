import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { KBIndex } from '@ask-saathi/shared-types';
import { parseHelpguideFile } from './parseHelpguide.js';
import { getDefaultEmbeddingProvider } from './embeddings/localEmbeddingProvider.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

const HELPGUIDE_PATH = resolve(__dirname, '../../../helpguide.md');
const OUTPUT_PATH = resolve(__dirname, '../../server/src/kb/index.json');

async function main() {
  console.log(`Parsing ${HELPGUIDE_PATH}...`);
  const entries = parseHelpguideFile(HELPGUIDE_PATH);
  console.log(`Parsed ${entries.length} KB entries.`);

  const provider = getDefaultEmbeddingProvider();
  console.log(`Embedding ${entries.length} questions with ${provider.modelName} (local, first run downloads the model)...`);

  const questions = entries.map((e) => e.question);
  const embeddings = await provider.embed(questions);

  const index: KBIndex = {
    generatedAt: new Date().toISOString(),
    model: provider.modelName,
    entries: entries.map((entry, i) => ({
      ...entry,
      embedding: embeddings[i]!,
    })),
  };

  mkdirSync(dirname(OUTPUT_PATH), { recursive: true });
  writeFileSync(OUTPUT_PATH, JSON.stringify(index, null, 2));
  console.log(`Wrote ${entries.length} embedded entries to ${OUTPUT_PATH}`);
}

main().catch((err) => {
  console.error('KB index build failed:', err);
  process.exit(1);
});
