import type { FeedbackRating, QueryResponse } from '@ask-saathi/shared-types';

export interface ChatMessage {
  id: string;
  role: 'user' | 'bot';
  timestamp: number;
  /** role === 'user' */
  text?: string;
  /** role === 'bot' */
  response?: QueryResponse;
  isLoading?: boolean;
}

export interface AskSaathiState {
  isOpen: boolean;
  messages: ChatMessage[];
  inputValue: string;
  isSearching: boolean;
  consecutiveOutOfScopeCount: number;
  feedbackByMessageId: Record<string, FeedbackRating>;
  scopeCardExpanded: boolean;
}

export const initialAskSaathiState: AskSaathiState = {
  isOpen: false,
  messages: [],
  inputValue: '',
  isSearching: false,
  consecutiveOutOfScopeCount: 0,
  feedbackByMessageId: {},
  scopeCardExpanded: false,
};
