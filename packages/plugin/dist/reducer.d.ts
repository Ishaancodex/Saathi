import { FeedbackRating, QueryResponse } from '@ask-saathi/shared-types';
import { AskSaathiState, ChatMessage } from './types.js';

export type AskSaathiAction = {
    type: 'OPEN_PANEL';
} | {
    type: 'CLOSE_PANEL';
} | {
    type: 'SET_INPUT_VALUE';
    value: string;
} | {
    type: 'SUBMIT_START';
    userMessage: ChatMessage;
    loadingMessageId: string;
} | {
    type: 'SUBMIT_SUCCESS';
    loadingMessageId: string;
    response: QueryResponse;
} | {
    type: 'SUBMIT_ERROR';
    loadingMessageId: string;
} | {
    type: 'SET_FEEDBACK';
    messageId: string;
    rating: FeedbackRating;
} | {
    type: 'APPEND_BOT_MESSAGE';
    message: ChatMessage;
} | {
    type: 'TOGGLE_SCOPE_CARD';
};
export declare function askSaathiReducer(state: AskSaathiState, action: AskSaathiAction): AskSaathiState;
