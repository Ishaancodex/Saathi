import { default as React } from 'react';
import { FeedbackRating } from '@ask-saathi/shared-types';
import { ChatMessage } from '../../types.js';

export interface BotBubbleProps {
    message: ChatMessage;
    feedback?: FeedbackRating;
    onRate: (rating: FeedbackRating) => void;
    onSelectClarificationOption: (question: string) => void;
    onChatAboutIt: () => void;
}
export declare function BotBubble({ message, feedback, onRate, onSelectClarificationOption, onChatAboutIt }: BotBubbleProps): React.JSX.Element;
