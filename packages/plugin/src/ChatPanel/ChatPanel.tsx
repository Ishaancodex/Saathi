import React, { useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useAskSaathi } from '../hooks/useAskSaathi.js';
import { ChatHeader } from './ChatHeader.js';
import { MessageList } from './MessageList.js';
import { ChatInput, type ChatInputHandle } from './ChatInput/ChatInput.js';
import { LiveSuggestion } from './ChatInput/LiveSuggestion.js';
import { StarterChips } from './StarterChips.js';
import './styles/tokens.css';

/**
 * Full-screen "new screen" takeover, mounted via createPortal to
 * document.body so it sits above the host app's z-index stacking. Renders
 * null until opened. This is a screen push (slides in from the right,
 * covers the whole viewport, no dimmed backdrop) rather than a modal/bottom
 * sheet — matching the Figma "ask-saathi" screens, which are full mobile
 * screens in their own right, not popups over the home screen.
 *
 * Must not reset CSS custom properties so it inherits the host's
 * [data-theme] ELF tokens (see styles/tokens.css) — the host is expected to
 * set data-theme on <html>/<body>, not a scoped subtree only.
 */
export function AskSaathiPanel() {
  const {
    state,
    close,
    setInputValue,
    submitMessage,
    submitSuggestion,
    submitCannedPrompt,
    sendFeedback,
    getLiveSuggestion,
  } = useAskSaathi();
  const showStarterChips = state.messages.length === 0 && state.inputValue.trim() === '';
  const chatInputRef = useRef<ChatInputHandle>(null);
  const focusChatInput = () => chatInputRef.current?.focus();

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {state.isOpen && (
        <motion.div
          className="ask-saathi-root"
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ type: 'spring', damping: 32, stiffness: 320 }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 2147483000,
            width: '100%',
            maxWidth: 480,
            margin: '0 auto',
            height: '100dvh',
            background: 'var(--as-bg-screen)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
          }}
        >
          <ChatHeader onClose={close} />
          <MessageList
            messages={state.messages}
            feedbackByMessageId={state.feedbackByMessageId}
            onRate={sendFeedback}
            onSelectClarificationOption={submitSuggestion}
            onChatAboutIt={focusChatInput}
          />
          <div
            style={{
              position: 'relative',
              padding: 16,
              background: 'linear-gradient(to bottom, rgba(235,235,235,0), var(--as-bg-card) 40%)',
            }}
          >
            {showStarterChips && <StarterChips onSelect={submitCannedPrompt} />}
            <LiveSuggestion
              value={state.inputValue}
              isSearching={state.isSearching}
              onConfirm={submitSuggestion}
              getLiveSuggestion={getLiveSuggestion}
            />
            <ChatInput
              ref={chatInputRef}
              value={state.inputValue}
              onChange={setInputValue}
              onSubmit={submitMessage}
              isSearching={state.isSearching}
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
