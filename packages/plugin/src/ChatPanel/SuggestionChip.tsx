import React from 'react';
import { motion } from 'framer-motion';

export interface SuggestionChipProps {
  question: string;
  onConfirm: () => void;
}

/** Medium-confidence match — "Did you mean: <question>?" the user can tap to confirm. */
export function SuggestionChip({ question, onConfirm }: SuggestionChipProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}
    >
      <span style={{ fontSize: 10, color: 'var(--as-tertiary)' }}>Did you mean?</span>
      <button
        type="button"
        onClick={onConfirm}
        style={{
          background: 'var(--as-bg-card)',
          border: '1px solid var(--as-card-border)',
          borderRadius: 'var(--as-radius-card)',
          boxShadow: 'var(--as-card-shadow)',
          padding: 12,
          fontSize: 12,
          cursor: 'pointer',
          color: 'var(--as-default)',
          whiteSpace: 'nowrap',
        }}
      >
        {question}
      </button>
    </motion.div>
  );
}
