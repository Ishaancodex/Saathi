import React from 'react';

/**
 * Vertical marquee looping between the 2 placeholder messages, matching the
 * Figma "Placeholder" component's 3-stacked-line construction (line 1 and 3
 * are the same message; cycling justify-content between them created the
 * loop). Implemented as plain CSS @keyframes rather than Framer Motion —
 * cheaper for a decorative, non-interactive loop.
 */
export function PlaceholderCarousel() {
  return (
    <div className="ask-saathi-placeholder-carousel" aria-hidden="true">
      <style>{`
        .ask-saathi-placeholder-carousel {
          height: 18px;
          overflow: hidden;
          position: relative;
          flex: 1;
          min-width: 0;
          color: var(--as-disabled);
          font-size: var(--as-font-size-body);
        }
        .ask-saathi-placeholder-carousel__track {
          display: flex;
          flex-direction: column;
          animation: ask-saathi-placeholder-cycle 6s infinite;
        }
        .ask-saathi-placeholder-carousel__line {
          height: 18px;
          line-height: 18px;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        @keyframes ask-saathi-placeholder-cycle {
          0%, 42% { transform: translateY(0); }
          50%, 92% { transform: translateY(-18px); }
          100% { transform: translateY(-36px); }
        }
      `}</style>
      <div className="ask-saathi-placeholder-carousel__track">
        <span className="ask-saathi-placeholder-carousel__line">How can I help you today?</span>
        <span className="ask-saathi-placeholder-carousel__line">
          Type <strong>&quot;help&quot;</strong> to see what I can do.
        </span>
        <span className="ask-saathi-placeholder-carousel__line">How can I help you today?</span>
      </div>
    </div>
  );
}
