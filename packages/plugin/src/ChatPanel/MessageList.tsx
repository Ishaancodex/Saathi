import React, { useEffect, useRef } from 'react';
import type { FeedbackRating } from '@ask-saathi/shared-types';
import type { ChatMessage } from '../types.js';
import { UserBubble } from './MessageBubble/UserBubble.js';
import { BotBubble } from './MessageBubble/BotBubble.js';
import { EmptyState } from './EmptyState.js';

export interface MessageListProps {
  messages: ChatMessage[];
  feedbackByMessageId: Record<string, FeedbackRating>;
  onRate: (messageId: string, rating: FeedbackRating) => void;
  onSelectClarificationOption: (question: string) => void;
  onChatAboutIt: () => void;
}

export function MessageList({ messages, feedbackByMessageId, onRate, onSelectClarificationOption, onChatAboutIt }: MessageListProps) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, messages[messages.length - 1]?.isLoading]);

  if (messages.length === 0) {
    return (
      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
        <EmptyState />
      </div>
    );
  }

  return (
    <div
      style={{
        flex: 1,
        overflowY: 'auto',
        padding: 16,
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
      }}
    >
      {messages.map((message) =>
        message.role === 'user' ? (
          <UserBubble key={message.id} text={message.text ?? ''} />
        ) : (
          <BotBubble
            key={message.id}
            message={message}
            feedback={feedbackByMessageId[message.id]}
            onRate={(rating) => onRate(message.id, rating)}
            onSelectClarificationOption={onSelectClarificationOption}
            onChatAboutIt={onChatAboutIt}
          />
        ),
      )}
      <div ref={endRef} />
    </div>
  );
}
