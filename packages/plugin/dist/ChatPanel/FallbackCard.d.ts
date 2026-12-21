import { default as React } from 'react';
import { FallbackPayload } from '@ask-saathi/shared-types';

export interface FallbackCardProps {
    fallback: FallbackPayload;
    /** Plays the one-shot reveal sweep once the card mounts loaded. */
    playRevealSweep?: boolean;
}
/**
 * Two-strike fallback: apology + business hours + a "Call Now" row. Per the
 * Figma reference this is NOT a bright green pill — it's the same subtle
 * card styling as everything else (bg-card, border, shadow), with a small
 * green circular icon badge + plain text label, separated from the hours
 * block by a divider line. Action is a plain tel: dial per product
 * decision, not a wa.me/WhatsApp link.
 */
export declare function FallbackCard({ fallback, playRevealSweep }: FallbackCardProps): React.JSX.Element;
