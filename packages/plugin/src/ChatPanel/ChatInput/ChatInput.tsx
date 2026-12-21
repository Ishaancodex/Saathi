import React, { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { PlaceholderCarousel } from '../PlaceholderCarousel.js';
import { LoadingDots } from '../LoadingDots.js';
import attachIcon from '../../assets/icons/attach.svg';
import sendDefaultIcon from '../../assets/icons/send-default.svg';
import sendFilledIcon from '../../assets/icons/send-filled.svg';
import sendSearchingIcon from '../../assets/icons/send-searching.svg';

export interface ChatInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (value: string) => void;
  isSearching: boolean;
  /**
   * Attachment upload affordance from the Figma "SearchActions" component —
   * NOT a v1.0 feature (fetch-only scope). Code-gated behind this prop
   * (default false) rather than removed, so a later phase can flip it on.
   */
  attachments?: boolean;
}

export interface ChatInputHandle {
  /** Focuses the text field — used by the clarification card's "chat about it" option so the user can type their own question instead of picking a suggestion. */
  focus: () => void;
}

/**
 * State machine per the Figma "SearchActions" reference: default (animated
 * placeholder) -> active-empty (blinking cursor) -> active-filled (send
 * button) -> searching (inline "Searching" + loading dots, replacing the
 * text row). The Figma's 5th "suggestion" variant — a "Did you mean?" chip
 * composed above the input row — is rendered by the sibling LiveSuggestion
 * component (see ChatPanel.tsx), live while the user types, matching Figma.
 *
 * A single always-mounted <input> backs every state (rather than swapping
 * element trees per state) so focus/caret position survive re-renders; the
 * animated placeholder is an absolutely-positioned overlay shown only when
 * empty + unfocused, and clicking it focuses the real input underneath.
 */
export const ChatInput = forwardRef<ChatInputHandle, ChatInputProps>(function ChatInput(
  { value, onChange, onSubmit, isSearching, attachments = false },
  ref,
) {
  const [isFocused, setIsFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const isFilled = value.trim().length > 0;
  const showPlaceholder = !isFilled && !isFocused && !isSearching;

  useImperativeHandle(ref, () => ({ focus: () => inputRef.current?.focus() }), []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFilled || isSearching) return;
    onSubmit(value);
  };

  return (
    <form
      onSubmit={handleSubmit}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: 12,
        background: 'var(--as-bg-disabled)',
        border: '1px solid var(--as-card-border)',
        borderRadius: 'var(--as-radius-card)',
        boxShadow: 'var(--as-card-shadow)',
      }}
    >
      <img src={attachIcon} alt="" aria-hidden="true" width={20} height={20} style={{ flexShrink: 0 }} />

      <div style={{ position: 'relative', flex: 1, minWidth: 0, height: 18 }}>
        {isSearching ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, height: '100%' }}>
            <span style={{ color: 'var(--as-disabled)', fontSize: 'var(--as-font-size-body)' }}>Searching</span>
            <LoadingDots />
          </div>
        ) : (
          <>
            {showPlaceholder && (
              <div
                style={{ position: 'absolute', inset: 0, cursor: 'text' }}
                onClick={() => inputRef.current?.focus()}
              >
                <PlaceholderCarousel />
              </div>
            )}
            <input
              ref={inputRef}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              aria-label="Ask Saathi a question"
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                border: 'none',
                outline: 'none',
                background: 'transparent',
                font: 'inherit',
                fontSize: 'var(--as-font-size-body)',
                color: 'var(--as-default)',
                opacity: showPlaceholder ? 0 : 1,
              }}
            />
          </>
        )}
      </div>

      <button
        type="submit"
        disabled={!isFilled || isSearching}
        aria-label="Send"
        style={{
          width: 32,
          height: 32,
          padding: 0,
          border: 'none',
          background: 'none',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: isFilled && !isSearching ? 'pointer' : 'default',
          flexShrink: 0,
        }}
      >
        <img
          src={isSearching ? sendSearchingIcon : isFilled ? sendFilledIcon : sendDefaultIcon}
          alt=""
          aria-hidden="true"
          width={32}
          height={32}
        />
      </button>
    </form>
  );
});
