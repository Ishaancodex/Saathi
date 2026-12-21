import { default as React } from 'react';
import { FeedbackRating } from '@ask-saathi/shared-types';

export interface FeedbackThumbsProps {
    rating?: FeedbackRating;
    onRate: (rating: FeedbackRating) => void;
}
/**
 * Thumbs up/down pair; selecting one recolors it and plays a one-shot shine
 * sweep. Both icons are the same "thumb" glyph exported from Figma — the
 * down button is the up glyph flipped vertically via CSS (scaleY(-1)),
 * matching the Figma "ChatFeedback" component's own construction, where the
 * down button's src swaps between the same outline/colored assets as the up
 * button but is rendered with a vertical flip rather than a distinct asset.
 */
export declare function FeedbackThumbs({ rating, onRate }: FeedbackThumbsProps): React.JSX.Element;
