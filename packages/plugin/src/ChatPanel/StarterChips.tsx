import React from 'react';

interface StarterChip {
  label: string;
  kbEntryId: string;
}

/**
 * Deterministic quick-start chips — each hardwired to a specific KB entry id
 * (not routed through the KB matcher) so the topic is guaranteed correct,
 * per the same 3 prompts shown on the Figma empty-chat screen (node 144:10361).
 */
const STARTER_CHIPS: StarterChip[] = [
  { label: 'Expecting someone?', kbEntryId: 'resident-app-how-to-guides-how-do-i-pre-approve-a-guest' },
  {
    label: 'Facing an issue?',
    kbEntryId: 'resident-app-how-to-guides-how-do-i-create-a-service-request-help-desk-complaint',
  },
  { label: 'Heading to Clubhouse?', kbEntryId: 'resident-app-how-to-guides-how-do-i-book-a-facility' },
];

export interface StarterChipsProps {
  onSelect: (kbEntryId: string, label: string) => void;
}

/** Docked above the input bar (not centered in the empty chat area) — hidden once a message exists or the user is typing. */
export function StarterChips({ onSelect }: StarterChipsProps) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'center', paddingBottom: 12 }}>
      {STARTER_CHIPS.map((chip) => (
        <button
          key={chip.kbEntryId}
          type="button"
          onClick={() => onSelect(chip.kbEntryId, chip.label)}
          style={{
            background: 'var(--as-bg-card)',
            border: '1px solid var(--as-card-border)',
            borderRadius: 'var(--as-radius-card)',
            boxShadow: 'var(--as-card-shadow)',
            padding: 12,
            fontSize: 12,
            fontWeight: 500,
            color: 'var(--as-default)',
            cursor: 'pointer',
            whiteSpace: 'nowrap',
          }}
        >
          {chip.label}
        </button>
      ))}
    </div>
  );
}
