import React, { useEffect, useRef, useState } from 'react';
import type { SuggestMatch } from '@ask-saathi/shared-types';
import { SuggestionChip } from '../SuggestionChip.js';

export interface LiveSuggestionProps {
  value: string;
  isSearching: boolean;
  onConfirm: (question: string) => void;
  getLiveSuggestion: (text: string, signal?: AbortSignal) => Promise<SuggestMatch | null>;
}

const DEBOUNCE_MS = 280;

/**
 * "Did you mean?" chip anchored top-right above the input row, live as the
 * user types — this is the pre-submit moment the Figma design intends
 * (ChatInput.tsx previously deviated from that by only surfacing it as a
 * post-submit transcript bubble; that path is now retired in favor of this).
 */
export function LiveSuggestion({ value, isSearching, onConfirm, getLiveSuggestion }: LiveSuggestionProps) {
  const [suggestion, setSuggestion] = useState<SuggestMatch | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    abortRef.current?.abort();

    const trimmed = value.trim();
    if (!trimmed || isSearching) {
      setSuggestion(null);
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;

    const timeout = setTimeout(async () => {
      try {
        const match = await getLiveSuggestion(trimmed, controller.signal);
        if (!controller.signal.aborted) setSuggestion(match);
      } catch {
        if (!controller.signal.aborted) setSuggestion(null);
      }
    }, DEBOUNCE_MS);

    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [value, isSearching, getLiveSuggestion]);

  if (!suggestion) return null;

  return (
    <div style={{ position: 'absolute', right: 16, bottom: '100%', marginBottom: 8, zIndex: 1 }}>
      <SuggestionChip
        question={suggestion.question}
        onConfirm={() => {
          setSuggestion(null);
          onConfirm(suggestion.question);
        }}
      />
    </div>
  );
}
