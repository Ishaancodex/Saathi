import React from 'react';
import type { SessionSummary } from '@ask-saathi/shared-types';

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

const th: React.CSSProperties = {
  textAlign: 'left',
  fontSize: 11,
  fontWeight: 600,
  color: 'var(--text-muted)',
  padding: '8px 12px',
  borderBottom: '1px solid var(--gridline)',
};

const td: React.CSSProperties = {
  padding: '10px 12px',
  fontSize: 13,
  color: 'var(--text-primary)',
  borderBottom: '1px solid var(--gridline)',
};

export interface SessionExplorerProps {
  sessions: SessionSummary[];
  selectedSessionId: string | null;
  onSelect: (sessionId: string) => void;
}

export function SessionExplorer({ sessions, selectedSessionId, onSelect }: SessionExplorerProps) {
  return (
    <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, overflow: 'hidden' }}>
      <h2 style={{ margin: 0, padding: '16px 16px 0', fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>
        Recent sessions
      </h2>
      <div style={{ overflowX: 'auto', maxHeight: 420, overflowY: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 12 }}>
          <thead>
            <tr>
              <th style={th}>Session</th>
              <th style={{ ...th, textAlign: 'right' }}>Messages</th>
              <th style={th}>Last active</th>
            </tr>
          </thead>
          <tbody>
            {sessions.length === 0 && (
              <tr>
                <td style={{ ...td, color: 'var(--text-muted)' }} colSpan={3}>
                  No sessions yet.
                </td>
              </tr>
            )}
            {sessions.map((session) => {
              const isSelected = session.id === selectedSessionId;
              return (
                <tr
                  key={session.id}
                  onClick={() => onSelect(session.id)}
                  style={{ cursor: 'pointer', background: isSelected ? 'var(--gridline)' : undefined }}
                >
                  <td style={{ ...td, fontFamily: 'monospace', fontSize: 12 }}>{session.id.slice(0, 8)}…</td>
                  <td style={{ ...td, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{session.messageCount}</td>
                  <td style={{ ...td, color: 'var(--text-secondary)' }}>{formatDateTime(session.lastActiveAt)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
