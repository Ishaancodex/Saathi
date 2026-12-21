import React from 'react';
import type { KpiSummary } from '@ask-saathi/shared-types';

type Status = 'good' | 'warning' | 'critical' | 'neutral';

function formatPercent(rate: number | null): string {
  return rate === null ? '—' : `${Math.round(rate * 100)}%`;
}

/** Stat-tile contract: label (sentence case, no trailing colon) + value (semibold). A status dot + the label text together satisfy "never color alone". */
function StatTile({ label, value, status = 'neutral' }: { label: string; value: string; status?: Status }) {
  const statusColor: Record<Status, string> = {
    good: 'var(--status-good)',
    warning: 'var(--status-warning)',
    critical: 'var(--status-critical)',
    neutral: 'var(--text-muted)',
  };

  return (
    <div
      style={{
        background: 'var(--surface)',
        border: '1px solid var(--border)',
        borderRadius: 12,
        padding: 16,
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        minWidth: 160,
        flex: '1 1 160px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <span
          aria-hidden="true"
          style={{ width: 8, height: 8, borderRadius: '50%', background: statusColor[status], flexShrink: 0 }}
        />
        <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{label}</span>
      </div>
      <span style={{ fontSize: 28, fontWeight: 600, color: 'var(--text-primary)' }}>{value}</span>
    </div>
  );
}

function rateStatus(rate: number | null, goodAbove: number, warningAbove: number): Status {
  if (rate === null) return 'neutral';
  if (rate >= goodAbove) return 'good';
  if (rate >= warningAbove) return 'warning';
  return 'critical';
}

function inverseRateStatus(rate: number | null, warningAbove: number, criticalAbove: number): Status {
  if (rate === null) return 'neutral';
  if (rate >= criticalAbove) return 'critical';
  if (rate >= warningAbove) return 'warning';
  return 'good';
}

export function KpiRow({ kpis }: { kpis: KpiSummary }) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
      <StatTile label="Total events" value={kpis.totalEvents.toLocaleString()} />
      <StatTile
        label="Containment rate"
        value={formatPercent(kpis.containmentRate)}
        status={rateStatus(kpis.containmentRate, 0.8, 0.6)}
      />
      <StatTile
        label="Fallback rate"
        value={formatPercent(kpis.fallbackRate)}
        status={inverseRateStatus(kpis.fallbackRate, 0.1, 0.25)}
      />
      <StatTile label="CSAT (thumbs)" value={formatPercent(kpis.csat.rate)} status={rateStatus(kpis.csat.rate, 0.8, 0.5)} />
      <StatTile
        label="Inferred dissatisfaction"
        value={formatPercent(kpis.inferredDissatisfactionRate)}
        status={inverseRateStatus(kpis.inferredDissatisfactionRate, 0.2, 0.4)}
      />
      <StatTile label="Groq cache hit rate" value={formatPercent(kpis.cache.hitRate)} />
    </div>
  );
}
