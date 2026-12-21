import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { RevealSweep } from './RevealSweep.js';

function ShimmerSweep() {
  return (
    <motion.div
      aria-hidden="true"
      initial={{ x: '-60%' }}
      animate={{ x: '160%' }}
      transition={{ duration: 1.1, repeat: Infinity, ease: 'linear' }}
      style={{
        position: 'absolute',
        top: 0,
        bottom: 0,
        width: '40%',
        background: 'linear-gradient(115deg, transparent, rgba(255,255,255,0.5), transparent)',
        transform: 'rotate(20deg) translateX(-60%)',
        pointerEvents: 'none',
      }}
    />
  );
}

/** Renders markdown-lite: numbered lines and a trailing "Note:" paragraph get their own block. */
function AnswerBody({ markdown }: { markdown: string }) {
  const lines = markdown.split('\n').filter(Boolean);
  return (
    <>
      {lines.map((line, i) => (
        <p key={i} style={{ margin: i === 0 ? '0 0 4px' : '4px 0 0', lineHeight: 1.5 }}>
          {line}
        </p>
      ))}
    </>
  );
}

export interface ResponseCardProps {
  isLoading: boolean;
  question?: string;
  answerMarkdown?: string;
  /** True for the widened best-effort 'closest_answer' scenario — shows a small disclaimer label. */
  isClosestMatch?: boolean;
  /** Plays the one-shot reveal sweep once the loaded content mounts. */
  playRevealSweep?: boolean;
}

/** Shimmer-while-loading, cross-fades to the verbatim helpguide.md answer. */
export function ResponseCard({
  isLoading,
  question,
  answerMarkdown,
  isClosestMatch,
  playRevealSweep,
}: ResponseCardProps) {
  return (
    <div
      style={{
        position: 'relative',
        overflow: 'hidden',
        minHeight: isLoading ? 96 : undefined,
        background: 'var(--as-bg-card)',
        border: '1px solid var(--as-card-border)',
        borderRadius: 'var(--as-radius-card)',
        boxShadow: 'var(--as-card-shadow)',
        padding: 16,
      }}
    >
      <AnimatePresence mode="wait">
        {isLoading ? (
          <motion.div key="loading" exit={{ opacity: 0 }}>
            <ShimmerSweep />
          </motion.div>
        ) : (
          <motion.div key="loaded" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}>
            <RevealSweep play={playRevealSweep} />
            {isClosestMatch && (
              <p style={{ margin: '0 0 4px', fontSize: 10, fontWeight: 600, color: 'var(--as-tertiary)' }}>
                Closest match
              </p>
            )}
            {question && (
              <p style={{ margin: '0 0 8px', fontWeight: 600 }}>{question}</p>
            )}
            {answerMarkdown && <AnswerBody markdown={answerMarkdown} />}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
