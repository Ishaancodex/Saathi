/**
 * Self-hosted embedding provider — no external API key or per-call cost.
 * Runs all-MiniLM-L6-v2 (ONNX, quantized) locally via @xenova/transformers.
 * The model is downloaded once on first use and cached under
 * node_modules/@xenova/transformers/.cache, then runs fully offline.
 *
 * Used both by the KB-build pipeline (offline, embedding all helpguide.md
 * questions) and by the server at query time (embedding the live user
 * message) — kept here as the single shared implementation so both stay
 * on the exact same model/pooling/normalization settings.
 */

export interface EmbeddingProvider {
  embed(texts: string[]): Promise<number[][]>;
}

const MODEL_NAME = 'Xenova/all-MiniLM-L6-v2';

type FeatureExtractionPipeline = (
  text: string,
  options: { pooling: 'mean'; normalize: boolean },
) => Promise<{ data: Float32Array | number[] }>;

let pipelinePromise: Promise<FeatureExtractionPipeline> | null = null;

async function getPipeline(): Promise<FeatureExtractionPipeline> {
  if (!pipelinePromise) {
    pipelinePromise = import('@xenova/transformers').then(({ pipeline }) =>
      pipeline('feature-extraction', MODEL_NAME) as unknown as Promise<FeatureExtractionPipeline>,
    );
  }
  return pipelinePromise;
}

export class LocalMiniLMEmbeddingProvider implements EmbeddingProvider {
  readonly modelName = MODEL_NAME;

  async embed(texts: string[]): Promise<number[][]> {
    const extractor = await getPipeline();
    const results: number[][] = [];
    for (const text of texts) {
      const output = await extractor(text, { pooling: 'mean', normalize: true });
      results.push(Array.from(output.data as ArrayLike<number>));
    }
    return results;
  }
}

let defaultProvider: LocalMiniLMEmbeddingProvider | null = null;

export function getDefaultEmbeddingProvider(): LocalMiniLMEmbeddingProvider {
  if (!defaultProvider) {
    defaultProvider = new LocalMiniLMEmbeddingProvider();
  }
  return defaultProvider;
}

export function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    const ai = a[i]!;
    const bi = b[i]!;
    dot += ai * bi;
    normA += ai * ai;
    normB += bi * bi;
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}
