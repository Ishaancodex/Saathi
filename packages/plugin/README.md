# @ask-saathi/plugin

React plug-in for "Ask Saathi" — the Phase 1 v1.0 FAQ chatbot for the Anacity resident app. Drop it into the app's existing bottom navbar; it renders a chat overlay that fetches answers from the `helpguide.md` knowledge base via `@ask-saathi/server`, with a correct fallback (business hours + call CTA) after two unresolved turns.

## Install (workspace)

This package is currently consumed from source inside the `Saathi` monorepo (`npm workspaces`). To vendor it into the real Anacity app repo, either:
- keep this monorepo as a git dependency / private npm package and install `@ask-saathi/plugin`, or
- `npm run build` (via Vite library mode) and copy `dist/` + `package.json` into the host app's own package registry.

## Usage

```tsx
import { AskSaathiProvider, AskSaathiNavIcon, AskSaathiPanel } from '@ask-saathi/plugin';

function App() {
  const askSaathiEnabled = useFeatureFlag('ask-saathi'); // host app's own flag system

  return (
    <AskSaathiProvider apiBaseUrl="https://ask-saathi.internal.anacity.com" enabled={askSaathiEnabled}>
      {/* ...rest of the app... */}
      <BottomNavbar>
        {/* existing nav items */}
        <AskSaathiNavIcon />
      </BottomNavbar>
      <AskSaathiPanel />
    </AskSaathiProvider>
  );
}
```

- `AskSaathiProvider` — holds all chat state (Context + reducer) and the API client. Wrap it around whatever part of the tree contains both the nav icon and the panel (typically the app root).
- `AskSaathiNavIcon` — renders **nothing** when `enabled={false}`. This plugin does not own feature-flag infrastructure; the host app decides when to pass `true`.
- `AskSaathiPanel` — the chat overlay itself. Renders `null` until opened (via the nav icon), then portals to `document.body` so it sits above the host's z-index stack. Safe to render once, anywhere in the tree.
- `useAskSaathi()` — escape hatch if the host app needs to open/close the panel programmatically, or read chat state elsewhere (e.g. a badge showing unread fallback state).

## Theming (ELF tokens)

The plugin does **not** define its own color palette — it consumes these CSS custom properties, which must already exist on the host app's `[data-theme]` (per-client ELF theme):

| Token | Purpose | Reference value |
|---|---|---|
| `--bg-bg-card` | assistant bubble / card background | `#ebebeb` |
| `--card` | card border | `#e2dddb` |
| `--radius-card` | card corner radius | `12px` |
| `--font-size-2` | body text size | `14px` |
| `--disabled` | placeholder / disabled text | `#9da7ae` |
| `--tertiary` | secondary label text | `#6f7a80` |
| `--default` | primary text | `#000000` |
| `--on-brand` | text on brand-colored surfaces | `#ffffff` |
| `--btn-btn-secondry` | secondary button surface | `#f5ded5` |
| `--bg-bg-disabled` | input bar background | `#f5f5f5` |
| `--bg-bg-error` | error/badge background | `#ffecec` |

If a token is missing, components fall back to the Figma reference value (see `src/ChatPanel/styles/tokens.css`) so the plugin still renders sensibly in isolation — but the host should confirm these are actually defined on `<html>`/`<body>`'s `[data-theme]`, not a scoped subtree only, or the panel (portaled to `document.body`) won't inherit them.

## Backend dependency

The plugin calls `${apiBaseUrl}/query` and `${apiBaseUrl}/feedback` — it does not embed any matching logic itself. `@ask-saathi/server` must be deployed and reachable at `apiBaseUrl`, and its KB index (`packages/server/src/kb/index.json`) must be rebuilt via `npm run kb:build` whenever `helpguide.md` changes.

## What's intentionally NOT in v1.0

- **Attachments**: `ChatInput` accepts an `attachments` prop (default `false`) matching the Figma component's file-upload affordance, but it's not rendered — file upload isn't part of the fetch-only v1.0 scope. Flip it on in a later phase without a rewrite.
- **Community/society/unit-level fetch**: the `/help` scope card only advertises FAQs + Fallback Support (config-driven via `packages/server/config/scope-card.json`) since those are the only capabilities actually live today.
- **WhatsApp integration**: the Fallback card's "Call Now" button is a plain `tel:` dial, not a `wa.me` deep link, despite the Figma mock's WhatsApp-styled icon.

## Local development / manual verification

See `apps/demo` for a working example: a fake bottom navbar + a `data-theme` toggle (light/dark mock tokens) to confirm no colors are hardcoded. Run `npm run dev:server` and `npm run dev:demo` from the repo root, then click through the 5 scenarios listed in the demo app's own instructions.
