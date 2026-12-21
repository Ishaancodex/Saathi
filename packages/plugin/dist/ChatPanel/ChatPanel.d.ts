import { default as React } from 'react';

/**
 * Full-screen "new screen" takeover, mounted via createPortal to
 * document.body so it sits above the host app's z-index stacking. Renders
 * null until opened. This is a screen push (slides in from the right,
 * covers the whole viewport, no dimmed backdrop) rather than a modal/bottom
 * sheet — matching the Figma "ask-saathi" screens, which are full mobile
 * screens in their own right, not popups over the home screen.
 *
 * Must not reset CSS custom properties so it inherits the host's
 * [data-theme] ELF tokens (see styles/tokens.css) — the host is expected to
 * set data-theme on <html>/<body>, not a scoped subtree only.
 */
export declare function AskSaathiPanel(): React.ReactPortal | null;
