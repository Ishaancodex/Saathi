import type { FeedbackRating, QueryResponse } from '@ask-saathi/shared-types';
import type { AskSaathiState, ChatMessage } from './types.js';

export type AskSaathiAction =
  | { type: 'OPEN_PANEL' }
  | { type: 'CLOSE_PANEL' }
  | { type: 'SET_INPUT_VALUE'; value: string }
  | { type: 'SUBMIT_START'; userMessage: ChatMessage; loadingMessageId: string }
  | { type: 'SUBMIT_SUCCESS'; loadingMessageId: string; response: QueryResponse }
  | { type: 'SUBMIT_ERROR'; loadingMessageId: string }
  | { type: 'SET_FEEDBACK'; messageId: string; rating: FeedbackRating }
  | { type: 'APPEND_BOT_MESSAGE'; message: ChatMessage }
  | { type: 'TOGGLE_SCOPE_CARD' };

export function askSaathiReducer(state: AskSaathiState, action: AskSaathiAction): AskSaathiState {
  switch (action.type) {
    case 'OPEN_PANEL':
      return { ...state, isOpen: true };

    case 'CLOSE_PANEL':
      return { ...state, isOpen: false };

    case 'SET_INPUT_VALUE':
      return { ...state, inputValue: action.value };

    case 'SUBMIT_START': {
      const loadingMessage: ChatMessage = {
        id: action.loadingMessageId,
        role: 'bot',
        timestamp: Date.now(),
        isLoading: true,
      };
      return {
        ...state,
        messages: [...state.messages, action.userMessage, loadingMessage],
        inputValue: '',
        isSearching: true,
      };
    }

    case 'SUBMIT_SUCCESS': {
      const messages = state.messages.map((message) =>
        message.id === action.loadingMessageId
          ? { ...message, isLoading: false, response: action.response }
          : message,
      );
      return {
        ...state,
        messages,
        isSearching: false,
        consecutiveOutOfScopeCount: action.response.newConsecutiveOutOfScopeCount,
      };
    }

    case 'SUBMIT_ERROR': {
      const messages = state.messages.filter((message) => message.id !== action.loadingMessageId);
      return { ...state, messages, isSearching: false };
    }

    case 'SET_FEEDBACK':
      return {
        ...state,
        feedbackByMessageId: { ...state.feedbackByMessageId, [action.messageId]: action.rating },
      };

    case 'APPEND_BOT_MESSAGE':
      return { ...state, messages: [...state.messages, action.message] };

    case 'TOGGLE_SCOPE_CARD':
      return { ...state, scopeCardExpanded: !state.scopeCardExpanded };

    default:
      return state;
  }
}
