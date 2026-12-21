import React from 'react';
import { useAskSaathi } from './hooks/useAskSaathi.js';

export interface AskSaathiNavIconProps {
  className?: string;
  label?: string;
}

/** Renders nothing when disabled — host app controls the feature flag. */
export function AskSaathiNavIcon({ className, label = 'Ask Saathi' }: AskSaathiNavIconProps) {
  const { enabled, open } = useAskSaathi();

  if (!enabled) return null;

  return (
    <button
      type="button"
      className={className}
      onClick={open}
      aria-label={label}
      data-testid="ask-saathi-nav-icon"
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 2,
        background: 'none',
        border: 'none',
        cursor: 'pointer',
        color: 'inherit',
        font: 'inherit',
      }}
    >
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M4 4h16v11H7l-3 3V4Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <circle cx="9" cy="9.5" r="1" fill="currentColor" />
        <circle cx="12" cy="9.5" r="1" fill="currentColor" />
        <circle cx="15" cy="9.5" r="1" fill="currentColor" />
      </svg>
      <span style={{ fontSize: 11 }}>{label}</span>
    </button>
  );
}
