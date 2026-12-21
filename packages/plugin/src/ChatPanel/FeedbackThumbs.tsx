import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { FeedbackRating } from '@ask-saathi/shared-types';
import thumbOutline from '../assets/icons/thumb-outline.svg';
import thumbOutlineAlt from '../assets/icons/thumb-outline-alt.svg';
import thumbUpPositive from '../assets/icons/thumb-up-positive.svg';
import thumbDownNegative from '../assets/icons/thumb-down-negative.svg';

export interface FeedbackThumbsProps {
  rating?: FeedbackRating;
  onRate: (rating: FeedbackRating) => void;
}

const PILL_BASE: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  padding: '8px 16px',
  borderRadius: 999,
  border: '1px solid var(--as-card-border)',
  background: 'var(--as-bg-card)',
  boxShadow: 'var(--as-card-shadow)',
  cursor: 'pointer',
  position: 'relative',
  overflow: 'hidden',
};

function Shine({ show }: { show: boolean }) {
  return (
    <AnimatePresence>
      {show && (
        <motion.span
          key="shine"
          initial={{ x: '-120%' }}
          animate={{ x: '220%' }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          style={{
            position: 'absolute',
            top: -10,
            bottom: -10,
            width: '30%',
            background:
              'linear-gradient(115deg, transparent, rgba(255,255,255,0.65), transparent)',
            transform: 'rotate(25deg)',
            pointerEvents: 'none',
          }}
        />
      )}
    </AnimatePresence>
  );
}

/**
 * Thumbs up/down pair; selecting one recolors it and plays a one-shot shine
 * sweep. Both icons are the same "thumb" glyph exported from Figma — the
 * down button is the up glyph flipped vertically via CSS (scaleY(-1)),
 * matching the Figma "ChatFeedback" component's own construction, where the
 * down button's src swaps between the same outline/colored assets as the up
 * button but is rendered with a vertical flip rather than a distinct asset.
 */
export function FeedbackThumbs({ rating, onRate }: FeedbackThumbsProps) {
  const [justRated, setJustRated] = React.useState<FeedbackRating | null>(null);

  const handleClick = (next: FeedbackRating) => {
    onRate(next);
    setJustRated(next);
  };

  const upIcon = rating === 'positive' ? thumbUpPositive : rating === 'negative' ? thumbOutlineAlt : thumbOutline;
  const downIcon = rating === 'negative' ? thumbDownNegative : rating === 'positive' ? thumbOutlineAlt : thumbOutline;

  return (
    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
      <button type="button" aria-label="Thumbs up" aria-pressed={rating === 'positive'} onClick={() => handleClick('positive')} style={PILL_BASE}>
        <Shine show={justRated === 'positive'} />
        <img src={upIcon} alt="" aria-hidden="true" width={16} height={16} />
      </button>
      <button type="button" aria-label="Thumbs down" aria-pressed={rating === 'negative'} onClick={() => handleClick('negative')} style={PILL_BASE}>
        <Shine show={justRated === 'negative'} />
        <img src={downIcon} alt="" aria-hidden="true" width={16} height={16} style={{ transform: 'scaleY(-1)' }} />
      </button>
    </div>
  );
}
