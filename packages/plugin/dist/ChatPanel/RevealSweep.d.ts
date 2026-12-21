import { default as React } from 'react';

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
export declare function RevealSweep({ play }: RevealSweepProps): React.JSX.Element;
