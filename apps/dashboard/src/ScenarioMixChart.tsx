import React from 'react';
import type { KpiSummary } from '@ask-saathi/shared-types';

const SCENARIO_LABELS: Record<string, string> = {
  help: 'Help',
  direct_answer: 'Direct answer',
  closest_answer: 'Closest answer',
  out_of_scope: 'Out of scope',
  actionable_redirect: 'Actionable redirect',
  fallback: 'Fallback',
};

// Fixed categorical order (dataviz skill palette.md) — never cycled or reassigned per render.
const SCENARIO_ORDER = ['help', 'direct_answer', 'closest_answer', 'actionable_redirect', 'out_of_scope', 'fallback'];
const SERIES_COLORS = ['var(--series-1)', 'var(--series-2)', 'var(--series-3)', 'var(--series-4)', 'var(--series-5)', 'var(--series-6)'];

/**
 * Horizontal bar breakdown of scenario mix. Each bar already carries a text
 * label to its left, so no separate color-legend box is needed — the label
 * is the identity channel, color is a consistent secondary cue per category.
 */
export function ScenarioMixChart({ kpis }: { kpis: KpiSummary }) {
  const max = Math.max(1, ...SCENARIO_ORDER.map((s) => kpis.scenarioMix[s] ?? 0));

  return (
    <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 16 }}>
      <h2 style={{ margin: '0 0 16px', fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>Scenario mix</h2>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {SCENARIO_ORDER.map((scenario, i) => {
          const count = kpis.scenarioMix[scenario] ?? 0;
          const widthPct = (count / max) * 100;
          return (
            <div key={scenario} style={{ display: 'grid', gridTemplateColumns: '140px 1fr 40px', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{SCENARIO_LABELS[scenario] ?? scenario}</span>
              <div style={{ background: 'var(--gridline)', borderRadius: 4, height: 20, position: 'relative' }}>
                <div
                  style={{
                    width: `${widthPct}%`,
                    height: 16,
                    marginTop: 2,
                    background: SERIES_COLORS[i],
                    borderRadius: 4,
                    minWidth: count > 0 ? 4 : 0,
                  }}
                />
              </div>
              <span style={{ fontSize: 12, color: 'var(--text-primary)', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                {count}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
