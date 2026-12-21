import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export interface RevealSweepProps {
  /** Plays the sweep once when this flips true; renders nothing otherwise. */
  play?: boolean;
}

/**
 * One-shot diagonal sweep played when a bot card first reveals its loaded
 * content — per Figma node 157:7004 ("ChatResponseBg"): blurred, ~20%-opacity
 * white bar, rotated ~25deg, sweeping across once (not looping, unlike the
 * ShimmerSweep used while a card is still loading in ResponseCard.tsx).
 */
export function RevealSweep({ play = false }: RevealSweepProps) {
  return (
    <AnimatePresence>
      {play && (
        <motion.div
          aria-hidden="true"
          initial={{ x: '-60%', opacity: 1 }}
          animate={{ x: '160%' }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            width: '40%',
            filter: 'blur(2px)',
            background: 'rgba(255,255,255,0.2)',
            transform: 'rotate(25deg) translateX(-60%)',
            pointerEvents: 'none',
          }}
        />
      )}
    </AnimatePresence>
  );
}
