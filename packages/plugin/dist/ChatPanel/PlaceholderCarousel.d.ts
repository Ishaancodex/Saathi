import { default as React } from 'react';

/**
 * Vertical marquee looping between the 2 placeholder messages, matching the
 * Figma "Placeholder" component's 3-stacked-line construction (line 1 and 3
 * are the same message; cycling justify-content between them created the
 * loop). Implemented as plain CSS @keyframes rather than Framer Motion —
 * cheaper for a decorative, non-interactive loop.
 */
export declare function PlaceholderCarousel(): React.JSX.Element;
