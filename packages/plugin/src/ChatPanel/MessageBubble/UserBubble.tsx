import React from 'react';
import { motion } from 'framer-motion';

export function UserBubble({ text }: { text: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      style={{ display: 'flex', justifyContent: 'flex-end' }}
    >
      <div
        style={{
          background: 'var(--as-bg-card)',
          border: '1px solid var(--as-card-border)',
          borderRadius: 'var(--as-radius-card)',
          boxShadow: 'var(--as-card-shadow)',
          padding: '10px 14px',
          maxWidth: '80%',
          fontSize: 'var(--as-font-size-body)',
        }}
      >
        {text}
      </div>
    </motion.div>
  );
}
