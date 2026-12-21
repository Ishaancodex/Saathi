import { default as React } from 'react';

export interface ChatInputProps {
    value: string;
    onChange: (value: string) => void;
    onSubmit: (value: string) => void;
    isSearching: boolean;
    /**
     * Attachment upload affordance from the Figma "SearchActions" component —
     * NOT a v1.0 feature (fetch-only scope). Code-gated behind this prop
     * (default false) rather than removed, so a later phase can flip it on.
     */
    attachments?: boolean;
}
export interface ChatInputHandle {
    /** Focuses the text field — used by the clarification card's "chat about it" option so the user can type their own question instead of picking a suggestion. */
    focus: () => void;
}
/**
 * State machine per the Figma "SearchActions" reference: default (animated
 * placeholder) -> active-empty (blinking cursor) -> active-filled (send
 * button) -> searching (inline "Searching" + loading dots, replacing the
 * text row). The Figma's 5th "suggestion" variant — a "Did you mean?" chip
 * composed above the input row — is rendered by the sibling LiveSuggestion
 * component (see ChatPanel.tsx), live while the user types, matching Figma.
 *
 * A single always-mounted <input> backs every state (rather than swapping
 * element trees per state) so focus/caret position survive re-renders; the
 * animated placeholder is an absolutely-positioned overlay shown only when
 * empty + unfocused, and clicking it focuses the real input underneath.
 */
export declare const ChatInput: React.ForwardRefExoticComponent<ChatInputProps & React.RefAttributes<ChatInputHandle>>;
