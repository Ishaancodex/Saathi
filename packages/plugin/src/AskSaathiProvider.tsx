import React, { createContext, useCallback, useMemo, useReducer, useRef } from 'react';
import type { FeedbackRating, SuggestMatch } from '@ask-saathi/shared-types';
import { askSaathiReducer } from './reducer.js';
import { initialAskSaathiState, type AskSaathiState, type ChatMessage } from './types.js';
import { AskSaathiApiClient } from './apiClient.js';
import { getOrCreateSessionId, touchSession } from './session.js';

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

export const AskSaathiContext = createContext<AskSaathiContextValue | null>(null);

function generateId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `id-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export interface AskSaathiProviderProps {
  apiBaseUrl: string;
  /** Gates only the nav icon's render — the host app owns feature-flag infra. */
  enabled: boolean;
  children: React.ReactNode;
}

export function AskSaathiProvider({ apiBaseUrl, enabled, children }: AskSaathiProviderProps) {
  const [state, dispatch] = useReducer(askSaathiReducer, initialAskSaathiState);
  const sessionIdRef = useRef<string>(getOrCreateSessionId());
  const apiClientRef = useRef<AskSaathiApiClient>(new AskSaathiApiClient(apiBaseUrl));

  const open = useCallback(() => dispatch({ type: 'OPEN_PANEL' }), []);
  const close = useCallback(() => dispatch({ type: 'CLOSE_PANEL' }), []);
  const setInputValue = useCallback((value: string) => dispatch({ type: 'SET_INPUT_VALUE', value }), []);
  const toggleScopeCard = useCallback(() => dispatch({ type: 'TOGGLE_SCOPE_CARD' }), []);

  const runQuery = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;

      const loadingMessageId = generateId();
      dispatch({
        type: 'SUBMIT_START',
        userMessage: { id: generateId(), role: 'user', timestamp: Date.now(), text: trimmed },
        loadingMessageId,
      });

      const lastBotMessage = [...state.messages].reverse().find((m) => m.role === 'bot' && m.response);
      const lastScenarioWasClosestAnswer = lastBotMessage?.response?.scenario === 'closest_answer';
      const lastEventId = lastBotMessage?.response?.eventId;
      const lastMatchedEntryId = lastBotMessage?.response?.matchedEntryId;

      touchSession(sessionIdRef.current);

      try {
        const response = await apiClientRef.current.query({
          sessionId: sessionIdRef.current,
          message: trimmed,
          context: {
            consecutiveOutOfScopeCount: state.consecutiveOutOfScopeCount,
            lastScenarioWasClosestAnswer,
            lastEventId,
            lastMatchedEntryId,
          },
        });
        dispatch({ type: 'SUBMIT_SUCCESS', loadingMessageId, response });
      } catch {
        dispatch({ type: 'SUBMIT_ERROR', loadingMessageId });
      }
    },
    [state.consecutiveOutOfScopeCount, state.messages],
  );

  const submitMessage = useCallback((text: string) => runQuery(text), [runQuery]);
  const submitSuggestion = useCallback((question: string) => runQuery(question), [runQuery]);

  const submitCannedPrompt = useCallback(async (kbEntryId: string, label: string) => {
    const loadingMessageId = generateId();
    dispatch({
      type: 'SUBMIT_START',
      userMessage: { id: generateId(), role: 'user', timestamp: Date.now(), text: label },
      loadingMessageId,
    });

    touchSession(sessionIdRef.current);

    const start = Date.now();
    try {
      // Run in parallel — logCanned's own failure shouldn't block or delay
      // showing the answer, so it's caught inline and just yields no eventId.
      const [answer, logResult] = await Promise.all([
        apiClientRef.current.getKbEntry(kbEntryId),
        apiClientRef.current
          .logCanned({ sessionId: sessionIdRef.current, kbEntryId, label })
          .catch(() => ({ eventId: undefined })),
      ]);
      if (!answer) throw new Error(`KB entry not found: ${kbEntryId}`);
      dispatch({
        type: 'SUBMIT_SUCCESS',
        loadingMessageId,
        response: {
          scenario: 'direct_answer',
          matchedEntryId: kbEntryId,
          matchedScore: 1,
          answer,
          // A canned flow is neither a hit nor a miss on the KB-matcher streak.
          newConsecutiveOutOfScopeCount: state.consecutiveOutOfScopeCount,
          latencyMs: Date.now() - start,
          eventId: logResult.eventId,
        },
      });
    } catch {
      dispatch({ type: 'SUBMIT_ERROR', loadingMessageId });
    }
  }, [state.consecutiveOutOfScopeCount]);

  const getLiveSuggestion = useCallback(async (text: string, signal?: AbortSignal) => {
    const trimmed = text.trim();
    if (!trimmed) return null;
    const { match } = await apiClientRef.current.suggest({ message: trimmed }, signal);
    return match;
  }, []);

  const sendFeedback = useCallback(async (messageId: string, rating: FeedbackRating) => {
    dispatch({ type: 'SET_FEEDBACK', messageId, rating });
    const message = state.messages.find((m) => m.id === messageId);

    // The wire messageId must be the server-issued chat_events id (eventId),
    // not the client's local React-key id, so /feedback can join back to a
    // real row. If it's missing (persistence failed, or an older message
    // from before this session's data model existed), there's nothing to
    // join to — the local feedback UI state above still updates either way.
    const eventId = message?.response?.eventId;
    if (!eventId) return;

    const triggersFallback = rating === 'negative' && message?.response?.scenario === 'closest_answer';
    try {
      const { fallback } = await apiClientRef.current.feedback({
        sessionId: sessionIdRef.current,
        messageId: eventId,
        matchedEntryId: message?.response?.matchedEntryId,
        rating,
        triggersFallback,
      });
      if (fallback) {
        const fallbackMessage: ChatMessage = {
          id: generateId(),
          role: 'bot',
          timestamp: Date.now(),
          response: {
            scenario: 'fallback',
            fallback,
            newConsecutiveOutOfScopeCount: 0,
            latencyMs: 0,
          },
        };
        dispatch({ type: 'APPEND_BOT_MESSAGE', message: fallbackMessage });
      }
    } catch {
      // Feedback is best-effort — a failed log call shouldn't disrupt the chat UI.
    }
  }, [state.messages]);

  const value = useMemo<AskSaathiContextValue>(
    () => ({
      state,
      enabled,
      open,
      close,
      setInputValue,
      submitMessage,
      submitSuggestion,
      submitCannedPrompt,
      sendFeedback,
      getLiveSuggestion,
      toggleScopeCard,
    }),
    [
      state,
      enabled,
      open,
      close,
      setInputValue,
      submitMessage,
      submitSuggestion,
      submitCannedPrompt,
      sendFeedback,
      getLiveSuggestion,
      toggleScopeCard,
    ],
  );

  return <AskSaathiContext.Provider value={value}>{children}</AskSaathiContext.Provider>;
}
