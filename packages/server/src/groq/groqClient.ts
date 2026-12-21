import Groq from 'groq-sdk';
import { loadGroqConfig } from '../config/loadConfig.js';

let client: Groq | null = null;

/** Lazy singleton — GROQ_API_KEY read inside the function, not at module scope (see index.ts's env-loading order). */
function getGroqClient(): Groq {
  if (client) return client;

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new Error('GROQ_API_KEY must be set to use the Groq client.');
  }

  client = new Groq({ apiKey });
  return client;
}

/**
 * Single chat-completion call. The system prompt is expected to be the
 * static config value (see groq.json) so Groq's own automatic prompt
 * caching applies to it — only userMessage should vary per call.
 * maxRetries: 0 so a timeout doesn't silently multiply latency (the SDK
 * retries twice by default); callers decide their own fallback on failure.
 */
export async function callGroq(systemPrompt: string, userMessage: string): Promise<string> {
  const config = loadGroqConfig();
  const completion = await getGroqClient().chat.completions.create(
    {
      model: config.model,
      temperature: config.temperature,
      max_tokens: config.maxTokens,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userMessage },
      ],
    },
    { timeout: config.timeoutMs, maxRetries: 0 },
  );

  const text = completion.choices[0]?.message?.content;
  if (!text) {
    throw new Error('Groq response contained no message content.');
  }
  return text;
}
