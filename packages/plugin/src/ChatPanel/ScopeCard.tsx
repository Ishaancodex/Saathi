import React from 'react';
import type { ScopeCardPayload } from '@ask-saathi/shared-types';
import { RevealSweep } from './RevealSweep.js';

export interface ScopeCardProps {
  scopeCard: ScopeCardPayload;
  expanded: boolean;
  onToggle: () => void;
  /** Collapsed view truncates the bullet list and shows "Read More…". */
  collapsible?: boolean;
  /** Plays the one-shot reveal sweep once the card mounts loaded. */
  playRevealSweep?: boolean;
}

/** Bulleted "what can I help with" card — content is entirely config-driven (scope-card.json). */
export function ScopeCard({ scopeCard, expanded, onToggle, collapsible = false, playRevealSweep }: ScopeCardProps) {
  const bullets = collapsible && !expanded ? scopeCard.bullets.slice(0, 1) : scopeCard.bullets;

  return (
    <div
      style={{
        position: 'relative',
        overflow: 'hidden',
        background: 'var(--as-bg-card)',
        border: '1px solid var(--as-card-border)',
        borderRadius: 'var(--as-radius-card)',
        boxShadow: 'var(--as-card-shadow)',
        padding: 12,
      }}
    >
      <RevealSweep play={playRevealSweep} />
      <p style={{ margin: '0 0 8px', fontWeight: 600 }}>{scopeCard.intro}</p>
      <ul style={{ margin: 0, paddingLeft: 18 }}>
        {bullets.map((bullet) => {
          const [label, ...rest] = bullet.split(':');
          const body = rest.join(':');
          return (
            <li key={bullet} style={{ marginBottom: 6, lineHeight: 1.4, fontWeight: 400 }}>
              {body ? (
                <>
                  <span style={{ fontWeight: 500 }}>{label}:</span>
                  {body}
                </>
              ) : (
                bullet
              )}
            </li>
          );
        })}
      </ul>
      {collapsible && scopeCard.bullets.length > 1 && (
        <button
          type="button"
          onClick={onToggle}
          style={{
            background: 'none',
            border: 'none',
            padding: 0,
            marginTop: 4,
            color: '#ee561f',
            cursor: 'pointer',
            fontSize: 12,
          }}
        >
          {expanded ? 'Show less' : 'Read More…'}
        </button>
      )}
    </div>
  );
}
