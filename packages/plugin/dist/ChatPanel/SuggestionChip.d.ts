import { default as React } from 'react';

export interface SuggestionChipProps {
    question: string;
    onConfirm: () => void;
}
/** Medium-confidence match — "Did you mean: <question>?" the user can tap to confirm. */
export declare function SuggestionChip({ question, onConfirm }: SuggestionChipProps): React.JSX.Element;
