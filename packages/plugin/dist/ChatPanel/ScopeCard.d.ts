import { default as React } from 'react';
import { ScopeCardPayload } from '@ask-saathi/shared-types';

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
export declare function ScopeCard({ scopeCard, expanded, onToggle, collapsible, playRevealSweep }: ScopeCardProps): React.JSX.Element;
