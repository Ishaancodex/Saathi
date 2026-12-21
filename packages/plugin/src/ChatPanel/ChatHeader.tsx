import React from 'react';
import closeIcon from '../assets/icons/close.svg';

export function ChatHeader({ onClose }: { onClose: () => void }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '12px 16px',
        background: 'var(--as-bg-card)',
        boxShadow: '4px 4px 10px rgba(174, 105, 85, 0.16)',
        position: 'relative',
        zIndex: 1,
      }}
    >
      <span style={{ flex: 1 }}>
        <span style={{ fontFamily: 'var(--as-font-family-display)', fontSize: 16, fontWeight: 400 }}>
          Ask Saathi{' '}
        </span>
        <span style={{ fontSize: 14, color: 'var(--as-tertiary)' }}>(AI Chatbot)</span>
      </span>
      <button
        type="button"
        onClick={onClose}
        aria-label="Close"
        style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', display: 'flex' }}
      >
        <img src={closeIcon} alt="" aria-hidden="true" width={20} height={20} />
      </button>
    </div>
  );
}
