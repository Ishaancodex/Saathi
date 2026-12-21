import React from 'react';
import type { TranscriptTurn } from '@ask-saathi/shared-types';

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit', second: '2-digit' });
}

export interface SessionDetailProps {
  sessionId: string | null;
  transcript: TranscriptTurn[];
  loading: boolean;
}

export function SessionDetail({ sessionId, transcript, loading }: SessionDetailProps) {
  return (
    <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 16 }}>
      <h2 style={{ margin: '0 0 12px', fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>
        {sessionId ? `Transcript — ${sessionId.slice(0, 8)}…` : 'Select a session'}
      </h2>

      {!sessionId && (
        <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0 }}>Click a session on the left to view its transcript.</p>
      )}
      {sessionId && loading && <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0 }}>Loading…</p>}
      {sessionId && !loading && transcript.length === 0 && (
        <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0 }}>No events in this session.</p>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, maxHeight: 480, overflowY: 'auto' }}>
        {transcript.map((turn) => (
          <div key={turn.eventId} style={{ borderBottom: '1px solid var(--gridline)', paddingBottom: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{turn.queryText}</span>
              <span style={{ fontSize: 11, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{formatTime(turn.createdAt)}</span>
            </div>
            <div style={{ display: 'flex', gap: 6, margin: '4px 0 6px', flexWrap: 'wrap' }}>
              <Badge text={turn.scenario} />
              <Badge text={turn.responseSource} muted />
              {turn.feedback && <Badge text={turn.feedback.rating === 'positive' ? '👍 rated' : '👎 rated'} />}
            </div>
            {turn.responseText && (
              <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: 0, whiteSpace: 'pre-line' }}>{turn.responseText}</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function Badge({ text, muted = false }: { text: string; muted?: boolean }) {
  return (
    <span
      style={{
        fontSize: 10,
        fontWeight: 600,
        padding: '2px 8px',
        borderRadius: 999,
        background: 'var(--gridline)',
        color: muted ? 'var(--text-muted)' : 'var(--text-secondary)',
      }}
    >
      {text}
    </span>
  );
}
