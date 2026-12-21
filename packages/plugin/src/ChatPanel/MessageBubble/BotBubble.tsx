import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import type { FeedbackRating } from '@ask-saathi/shared-types';
import type { ChatMessage } from '../../types.js';
import { ResponseCard } from '../ResponseCard.js';
import { ScopeCard } from '../ScopeCard.js';
import { FallbackCard } from '../FallbackCard.js';
import { FeedbackThumbs } from '../FeedbackThumbs.js';
import { ClarificationOptions } from '../ClarificationOptions.js';

export interface BotBubbleProps {
  message: ChatMessage;
  feedback?: FeedbackRating;
  onRate: (rating: FeedbackRating) => void;
  onSelectClarificationOption: (question: string) => void;
  onChatAboutIt: () => void;
}

export function BotBubble({ message, feedback, onRate, onSelectClarificationOption, onChatAboutIt }: BotBubbleProps) {
  const wrapperStyle: React.CSSProperties = { display: 'flex', flexDirection: 'column', gap: 8, maxWidth: '85%' };

  // Plays each bot card's one-shot reveal sweep exactly once: either when
  // this message flips from loading to loaded (the BotBubble instance
  // persists across that transition since MessageList keys it by stable
  // message.id), or immediately on mount for messages that are already
  // loaded when first rendered (e.g. a canned-flow answer or the synthetic
  // apology card appended after a thumbs-down).
  const wasLoadingRef = useRef(message.isLoading);
  const hasPlayedRef = useRef(false);
  const [playSweep, setPlaySweep] = useState(false);

  useEffect(() => {
    const transitioned = wasLoadingRef.current && !message.isLoading;
    const mountsLoaded = !hasPlayedRef.current && !message.isLoading;
    wasLoadingRef.current = message.isLoading;

    if (transitioned || mountsLoaded) {
      hasPlayedRef.current = true;
      setPlaySweep(true);
      const timeout = setTimeout(() => setPlaySweep(false), 700);
      return () => clearTimeout(timeout);
    }
  }, [message.isLoading]);

  if (message.isLoading || !message.response) {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={wrapperStyle}>
        <ResponseCard isLoading />
      </motion.div>
    );
  }

  const { response } = message;

  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }} style={wrapperStyle}>
      {response.scenario === 'help' && response.scopeCard && (
        <ScopeCard scopeCard={response.scopeCard} expanded onToggle={() => {}} playRevealSweep={playSweep} />
      )}

      {response.scenario === 'direct_answer' && response.answer && (
        <ResponseCard
          isLoading={false}
          question={response.answer.question}
          answerMarkdown={response.answer.answerMarkdown}
          playRevealSweep={playSweep}
        />
      )}

      {response.scenario === 'closest_answer' && response.answer && (
        <ResponseCard
          isLoading={false}
          question={response.answer.question}
          answerMarkdown={response.answer.answerMarkdown}
          isClosestMatch
          playRevealSweep={playSweep}
        />
      )}

      {response.scenario === 'clarification' && response.clarification && (
        <ClarificationOptions
          clarification={response.clarification}
          onSelect={onSelectClarificationOption}
          onChatAboutIt={onChatAboutIt}
        />
      )}

      {response.scenario === 'out_of_scope' && response.outOfScopeMessage && (
        <TextBubble text={response.outOfScopeMessage} />
      )}

      {response.scenario === 'actionable_redirect' && response.redirect && (
        <TextBubble text={response.redirect.message} />
      )}

      {response.scenario === 'fallback' && response.fallback && (
        <FallbackCard fallback={response.fallback} playRevealSweep={playSweep} />
      )}

      <FeedbackThumbs rating={feedback} onRate={onRate} />
    </motion.div>
  );
}

function TextBubble({ text }: { text: string }) {
  return (
    <div
      style={{
        background: 'var(--as-bg-card)',
        border: '1px solid var(--as-card-border)',
        borderRadius: 'var(--as-radius-card)',
        boxShadow: 'var(--as-card-shadow)',
        padding: '10px 14px',
        whiteSpace: 'pre-line',
        lineHeight: 1.5,
      }}
    >
      {text}
    </div>
  );
}
