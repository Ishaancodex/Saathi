import React from 'react';
import type { FaqRow } from '@ask-saathi/shared-types';

function relativeDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

const th: React.CSSProperties = {
  textAlign: 'left',
  fontSize: 11,
  fontWeight: 600,
  color: 'var(--text-muted)',
  padding: '8px 12px',
  borderBottom: '1px solid var(--gridline)',
  whiteSpace: 'nowrap',
};

const td: React.CSSProperties = {
  padding: '10px 12px',
  fontSize: 13,
  color: 'var(--text-primary)',
  borderBottom: '1px solid var(--gridline)',
  verticalAlign: 'top',
};

export function FaqLeaderboard({ rows }: { rows: FaqRow[] }) {
  return (
    <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, overflow: 'hidden' }}>
      <h2 style={{ margin: 0, padding: '16px 16px 0', fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>
        Frequently asked questions
      </h2>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 12 }}>
          <thead>
            <tr>
              <th style={th}>Question</th>
              <th style={th}>Status</th>
              <th style={{ ...th, textAlign: 'right' }}>Asked</th>
              <th style={{ ...th, textAlign: 'right' }}>👍</th>
              <th style={{ ...th, textAlign: 'right' }}>👎</th>
              <th style={{ ...th, textAlign: 'right' }}>Inferred 👎</th>
              <th style={th}>Last asked</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td style={{ ...td, color: 'var(--text-muted)' }} colSpan={7}>
                  No questions logged yet.
                </td>
              </tr>
            )}
            {rows.map((row) => (
              <tr key={row.bucketKey}>
                <td style={{ ...td, maxWidth: 360 }}>
                  {row.question}
                  {row.section && <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{row.section}</div>}
                </td>
                <td style={td}>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 600,
                      color: row.bucketType === 'matched' ? 'var(--status-good)' : 'var(--status-warning)',
                    }}
                  >
                    {row.bucketType === 'matched' ? 'Answered' : 'Content gap'}
                  </span>
                </td>
                <td style={{ ...td, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{row.totalFrequency}</td>
                <td style={{ ...td, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{row.satisfiedCount}</td>
                <td style={{ ...td, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{row.dissatisfiedCount}</td>
                <td style={{ ...td, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{row.inferredDissatisfiedCount}</td>
                <td style={{ ...td, color: 'var(--text-secondary)' }}>{relativeDate(row.lastAskedAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
