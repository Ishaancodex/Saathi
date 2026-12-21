import React, { useEffect, useState } from 'react';
import type { FaqRow, KpiSummary, SessionSummary, TranscriptTurn } from '@ask-saathi/shared-types';
import { getFaqLeaderboard, getKpis, getSessionTranscript, listSessions } from './apiClient.js';
import { KpiRow } from './KpiRow.js';
import { ScenarioMixChart } from './ScenarioMixChart.js';
import { FaqLeaderboard } from './FaqLeaderboard.js';
import { SessionExplorer } from './SessionExplorer.js';
import { SessionDetail } from './SessionDetail.js';

export default function App() {
  const [kpis, setKpis] = useState<KpiSummary | null>(null);
  const [faqRows, setFaqRows] = useState<FaqRow[]>([]);
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [transcript, setTranscript] = useState<TranscriptTurn[]>([]);
  const [transcriptLoading, setTranscriptLoading] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [kpiData, faqData, sessionData] = await Promise.all([getKpis(), getFaqLeaderboard(), listSessions()]);
        setKpis(kpiData);
        setFaqRows(faqData.rows);
        setSessions(sessionData.sessions);
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (!selectedSessionId) return;
    setTranscriptLoading(true);
    getSessionTranscript(selectedSessionId)
      .then((res) => setTranscript(res.transcript))
      .catch((err) => setError(err instanceof Error ? err.message : String(err)))
      .finally(() => setTranscriptLoading(false));
  }, [selectedSessionId]);

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', padding: 24 }}>
      <h1 style={{ fontSize: 20, fontWeight: 600, margin: '0 0 20px', color: 'var(--text-primary)' }}>Ask Saathi — Analytics</h1>

      {error && (
        <div
          style={{
            background: 'var(--status-critical)',
            color: '#fff',
            borderRadius: 8,
            padding: 12,
            marginBottom: 20,
            fontSize: 13,
          }}
        >
          {error} — check that DASHBOARD_ACCESS_TOKEN (server) and VITE_DASHBOARD_ACCESS_TOKEN (this app's .env.local)
          match, and that the backend is running.
        </div>
      )}

      {loading && !kpis && <p style={{ color: 'var(--text-muted)' }}>Loading…</p>}

      {kpis && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <KpiRow kpis={kpis} />
          <ScenarioMixChart kpis={kpis} />
          <FaqLeaderboard rows={faqRows} />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: 20, alignItems: 'start' }}>
            <SessionExplorer sessions={sessions} selectedSessionId={selectedSessionId} onSelect={setSelectedSessionId} />
            <SessionDetail sessionId={selectedSessionId} transcript={transcript} loading={transcriptLoading} />
          </div>
        </div>
      )}
    </div>
  );
}
