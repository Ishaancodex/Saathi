import type { FaqResponse, KpiSummary, SessionTranscriptResponse, SessionsResponse } from '@ask-saathi/shared-types';

const API_BASE_URL = '/ask-saathi-api';

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    headers: { 'x-dashboard-token': import.meta.env.VITE_DASHBOARD_ACCESS_TOKEN },
  });
  if (!res.ok) {
    throw new Error(`Ask Saathi analytics ${path} failed: ${res.status}`);
  }
  return (await res.json()) as T;
}

export function getKpis(): Promise<KpiSummary> {
  return getJson<KpiSummary>('/analytics/kpis');
}

export function getFaqLeaderboard(limit = 50): Promise<FaqResponse> {
  return getJson<FaqResponse>(`/analytics/faq?limit=${limit}`);
}

export function listSessions(limit = 50, offset = 0): Promise<SessionsResponse> {
  return getJson<SessionsResponse>(`/analytics/sessions?limit=${limit}&offset=${offset}`);
}

export function getSessionTranscript(sessionId: string): Promise<SessionTranscriptResponse> {
  return getJson<SessionTranscriptResponse>(`/analytics/sessions/${encodeURIComponent(sessionId)}`);
}
