import { default as React } from 'react';
import { SuggestMatch } from '@ask-saathi/shared-types';

export interface LiveSuggestionProps {
    value: string;
    isSearching: boolean;
    onConfirm: (question: string) => void;
    getLiveSuggestion: (text: string, signal?: AbortSignal) => Promise<SuggestMatch | null>;
}
/**
 * "Did you mean?" chip anchored top-right above the input row, live as the
 * user types — this is the pre-submit moment the Figma design intends
 * (ChatInput.tsx previously deviated from that by only surfacing it as a
 * post-submit transcript bubble; that path is now retired in favor of this).
 */
export declare function LiveSuggestion({ value, isSearching, onConfirm, getLiveSuggestion }: LiveSuggestionProps): React.JSX.Element | null;
