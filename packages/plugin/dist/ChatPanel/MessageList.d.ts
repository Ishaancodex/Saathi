import { default as React } from 'react';
import { FeedbackRating } from '@ask-saathi/shared-types';
import { ChatMessage } from '../types.js';

export interface MessageListProps {
    messages: ChatMessage[];
    feedbackByMessageId: Record<string, FeedbackRating>;
    onRate: (messageId: string, rating: FeedbackRating) => void;
    onSelectClarificationOption: (question: string) => void;
    onChatAboutIt: () => void;
}
export declare function MessageList({ messages, feedbackByMessageId, onRate, onSelectClarificationOption, onChatAboutIt }: MessageListProps): React.JSX.Element;
