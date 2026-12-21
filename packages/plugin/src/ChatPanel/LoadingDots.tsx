import React from 'react';
import { motion } from 'framer-motion';

const DOTS = [0, 1, 2];

/** 3-dot staggered bounce, matching the Figma "AnimationLoader" 4-keyframe wave. */
export function LoadingDots() {
  return (
    <div style={{ display: 'flex', gap: 4, alignItems: 'center', height: 24 }} aria-label="Loading">
      {DOTS.map((i) => (
        <motion.span
          key={i}
          style={{
            width: 6,
            height: 6,
            borderRadius: '50%',
            background: 'var(--as-disabled)',
            display: 'inline-block',
          }}
          animate={{ y: [0, -3, 0] }}
          transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15, ease: 'easeInOut' }}
        />
      ))}
    </div>
  );
}
