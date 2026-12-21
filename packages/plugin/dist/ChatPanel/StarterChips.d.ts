import { default as React } from 'react';

export interface StarterChipsProps {
    onSelect: (kbEntryId: string, label: string) => void;
}
/** Docked above the input bar (not centered in the empty chat area) — hidden once a message exists or the user is typing. */
export declare function StarterChips({ onSelect }: StarterChipsProps): React.JSX.Element;
