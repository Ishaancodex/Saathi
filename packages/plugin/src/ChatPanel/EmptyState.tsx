import React from 'react';
import { motion } from 'framer-motion';
import emptyStateRobot from '../assets/illustrations/empty-state-robot.png';

/** Shown before the user's first message — mascot illustration. Starter chips live in StarterChips.tsx, docked above the input bar. */
export function EmptyState() {
  return (
    <div
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px 0',
      }}
    >
      <motion.img
        src={emptyStateRobot}
        alt=""
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        style={{ width: 171, height: 171, objectFit: 'contain' }}
      />
    </div>
  );
}
