import { default as React } from 'react';
import { FeedbackRating, SuggestMatch } from '@ask-saathi/shared-types';
import { AskSaathiState } from './types.js';

export interface AskSaathiContextValue {
    state: AskSaathiState;
    enabled: boolean;
    open: () => void;
    close: () => void;
    setInputValue: (value: string) => void;
    submitMessage: (text: string) => Promise<void>;
    submitSuggestion: (question: string) => Promise<void>;
    submitCannedPrompt: (kbEntryId: string, label: string) => Promise<void>;
    sendFeedback: (messageId: string, rating: FeedbackRating) => Promise<void>;
    getLiveSuggestion: (text: string, signal?: AbortSignal) => Promise<SuggestMatch | null>;
    toggleScopeCard: () => void;
}
export declare const AskSaathiContext: React.Context<AskSaathiContextValue | null>;
export interface AskSaathiProviderProps {
    apiBaseUrl: string;
    /** Gates only the nav icon's render — the host app owns feature-flag infra. */
    enabled: boolean;
    children: React.ReactNode;
}
export declare function AskSaathiProvider({ apiBaseUrl, enabled, children }: AskSaathiProviderProps): React.JSX.Element;
