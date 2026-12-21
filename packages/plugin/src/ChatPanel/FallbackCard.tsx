import React from 'react';
import type { FallbackPayload } from '@ask-saathi/shared-types';
import phoneIcon from '../assets/icons/call-now-phone.svg';
import { RevealSweep } from './RevealSweep.js';

export interface FallbackCardProps {
  fallback: FallbackPayload;
  /** Plays the one-shot reveal sweep once the card mounts loaded. */
  playRevealSweep?: boolean;
}

/**
 * Two-strike fallback: apology + business hours + a "Call Now" row. Per the
 * Figma reference this is NOT a bright green pill — it's the same subtle
 * card styling as everything else (bg-card, border, shadow), with a small
 * green circular icon badge + plain text label, separated from the hours
 * block by a divider line. Action is a plain tel: dial per product
 * decision, not a wa.me/WhatsApp link.
 */
export function FallbackCard({ fallback, playRevealSweep }: FallbackCardProps) {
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
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
      }}
    >
      <RevealSweep play={playRevealSweep} />
      <p style={{ margin: 0, lineHeight: 1.3, fontWeight: 400 }}>{fallback.message}</p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <p style={{ margin: 0, fontWeight: 600 }}>Opening Hours</p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 12, lineHeight: '16px' }}>
          {fallback.hours.map((entry) => (
            <div key={entry.day} style={{ display: 'flex', gap: 12 }}>
              <p style={{ flex: 1, margin: 0 }}>{entry.day}</p>
              <p style={{ flex: 1, margin: 0, color: entry.closed ? 'var(--as-negative)' : 'var(--as-default)' }}>
                {entry.closed ? 'Closed' : `${entry.open} – ${entry.close}`}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div style={{ height: 1, background: 'var(--as-card-border)', width: '100%' }} />

      <a
        href={`tel:${fallback.callNumber}`}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 4,
          background: 'var(--as-bg-card)',
          border: '1px solid var(--as-card-border)',
          borderRadius: 'var(--as-radius-card)',
          boxShadow: 'var(--as-card-shadow)',
          padding: 12,
          textDecoration: 'none',
          color: 'var(--as-default)',
          fontWeight: 500,
          fontSize: 12,
        }}
      >
        <span
          style={{
            width: 18,
            height: 18,
            borderRadius: '50%',
            background: 'var(--as-btn-success)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <img src={phoneIcon} alt="" aria-hidden="true" width={8} height={8} />
        </span>
        Call Now
      </a>
    </div>
  );
}
