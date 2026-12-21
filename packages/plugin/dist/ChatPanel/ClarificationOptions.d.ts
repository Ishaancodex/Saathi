import { default as React } from 'react';
import { ClarificationPayload } from '@ask-saathi/shared-types';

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
export declare function ClarificationOptions({ clarification, onSelect, onChatAboutIt }: ClarificationOptionsProps): React.JSX.Element;
