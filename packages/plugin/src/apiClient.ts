import type {
  FeedbackRequest,
  FeedbackResponse,
  LogCannedRequest,
  LogCannedResponse,
  MatchedAnswer,
  QueryRequest,
  QueryResponse,
  SuggestRequest,
  SuggestResponse,
} from '@ask-saathi/shared-types';

export class AskSaathiApiClient {
  constructor(private readonly baseUrl: string) {}

  async query(request: QueryRequest): Promise<QueryResponse> {
    const res = await fetch(`${this.baseUrl}/query`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    });
    if (!res.ok) {
      throw new Error(`Ask Saathi /query failed: ${res.status}`);
    }
    return (await res.json()) as QueryResponse;
  }

  async feedback(request: FeedbackRequest): Promise<FeedbackResponse> {
    const res = await fetch(`${this.baseUrl}/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    });
    if (!res.ok) {
      throw new Error(`Ask Saathi /feedback failed: ${res.status}`);
    }
    return (await res.json()) as FeedbackResponse;
  }

  async suggest(request: SuggestRequest, signal?: AbortSignal): Promise<SuggestResponse> {
    const res = await fetch(`${this.baseUrl}/suggest`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
      signal,
    });
    if (!res.ok) {
      throw new Error(`Ask Saathi /suggest failed: ${res.status}`);
    }
    return (await res.json()) as SuggestResponse;
  }

  async getKbEntry(id: string): Promise<MatchedAnswer | null> {
    const res = await fetch(`${this.baseUrl}/kb/entry/${encodeURIComponent(id)}`);
    if (res.status === 404) return null;
    if (!res.ok) {
      throw new Error(`Ask Saathi /kb/entry failed: ${res.status}`);
    }
    return (await res.json()) as MatchedAnswer;
  }

  async logCanned(request: LogCannedRequest): Promise<LogCannedResponse> {
    const res = await fetch(`${this.baseUrl}/log/canned`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    });
    if (!res.ok) {
      throw new Error(`Ask Saathi /log/canned failed: ${res.status}`);
    }
    return (await res.json()) as LogCannedResponse;
  }
}
