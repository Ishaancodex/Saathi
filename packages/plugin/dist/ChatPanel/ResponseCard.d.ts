import { default as React } from 'react';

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
export declare function ResponseCard({ isLoading, question, answerMarkdown, isClosestMatch, playRevealSweep, }: ResponseCardProps): React.JSX.Element;
