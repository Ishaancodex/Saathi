import React from 'react';
import { motion } from 'framer-motion';
import type { ClarificationPayload } from '@ask-saathi/shared-types';

export interface ClarificationOptionsProps {
  clarification: ClarificationPayload;
  onSelect: (question: string) => void;
  /** None of the suggestions fit — focuses the chat input so the resident can type their own question instead, which is answered on its own merits rather than reusing any of these options. */
  onChatAboutIt: () => void;
}

/**
 * Disambiguation menu for a genuine multi-candidate toss-up — reuses
 * SuggestionChip's visual/interaction treatment (same card styling), just
 * stacked as 2-3 options instead of one. Picking an option re-submits that
 * exact KB question text via the existing submitSuggestion flow, which then
 * resolves confidently through the normal direct_answer path.
 */
export function ClarificationOptions({ clarification, onSelect, onChatAboutIt }: ClarificationOptionsProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
    >
      <p style={{ margin: 0, fontSize: 13, color: 'var(--as-default)' }}>{clarification.message}</p>
      {clarification.options.map((option) => (
        <button
          key={option.matchedEntryId}
          type="button"
          onClick={() => onSelect(option.question)}
          style={{
            background: 'var(--as-bg-card)',
            border: '1px solid var(--as-card-border)',
            borderRadius: 'var(--as-radius-card)',
            boxShadow: 'var(--as-card-shadow)',
            padding: 12,
            fontSize: 12,
            textAlign: 'left',
            cursor: 'pointer',
            color: 'var(--as-default)',
          }}
        >
          {option.question}
        </button>
      ))}
      <button
        type="button"
        onClick={onChatAboutIt}
        style={{
          background: 'transparent',
          border: '1px dashed var(--as-card-border)',
          borderRadius: 'var(--as-radius-card)',
          padding: 12,
          fontSize: 12,
          textAlign: 'left',
          cursor: 'pointer',
          color: 'var(--as-disabled)',
        }}
      >
        None of these — let me type it
      </button>
    </motion.div>
  );
}
