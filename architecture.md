# Ask Saathi — Architecture

Ask Saathi is a help-desk chatbot for a residential-society app ("ANACITY").
It answers resident questions by matching them against a knowledge base
extracted from `helpguide.md`, using local embeddings for retrieval and Groq
(Llama) for RAG-style answer generation, with Supabase for persistence and a
small internal analytics dashboard on top.

This document describes the system as it exists in the codebase today, not
as originally planned — see `roadmap.md` for phase history.

## 1. High-level shape

```
┌─────────────────────┐        ┌──────────────────────────────┐
│  Host app (demo)     │        │  Fastify server (packages/server) │
│  packages/plugin     │  HTTP  │                                    │
│  <AskSaathiProvider>  ├───────▶  /query /suggest /feedback         │
│  <AskSaathiPanel>     │        │  /kb/entry/:id /log/canned         │
└─────────────────────┘        │  /analytics/* (token-gated)         │
                                 └───────┬──────────────┬─────────────┘
                                         │              │
                        local, in-process│              │ HTTPS
                          MiniLM embeddings          Groq API (Llama)
                          + KB index.json            (answer generation)
                                         │
                                         ▼
                              ┌─────────────────────┐
                              │ Supabase (Postgres)  │
                              │ sessions, chat_events,│
                              │ feedback_events,      │
                              │ response_cache        │
                              └─────────────────────┘
```

Everything the bot "knows" comes from one source file, `helpguide.md`, which
is parsed and embedded **offline** into `packages/server/src/kb/index.json`
by `packages/kb-pipeline`. At request time the server does a linear
in-memory cosine-similarity scan over that ~100-entry index — there is no
vector database, and no LLM call in the retrieval path. Groq is only used to
turn a matched KB answer into a nicely-phrased response (RAG generation), and
even that is optional — a raw KB markdown fallback exists if Groq is
unavailable.

## 2. Monorepo layout

npm workspaces, `packages/*` + `apps/*`:

```
packages/
  shared-types/    Pure TS types shared by every other package (no runtime code)
  kb-pipeline/      Offline: parses helpguide.md, generates embeddings, writes index.json
  server/           Fastify API: matching, routing/decision logic, Groq, Supabase, analytics
  plugin/           Embeddable React chat widget (published as a library: ES + CJS + .d.ts)
apps/
  demo/             Vite app that mounts the plugin against a mock "resident app" home screen
  dashboard/        Vite app: internal analytics UI, calls the server's token-gated /analytics/* routes
```

Root-level `helpguide.md` is the single content source of truth. `roadmap.md`
documents the phased build history (Supabase persistence, Groq integration,
dashboard, typo/clarification handling).

## 3. KB build pipeline (offline, `packages/kb-pipeline`)

Run via `npm run kb:build` (→ `buildIndex.ts`). Not part of the request path.

1. **`parseHelpguide.ts`** — parses `helpguide.md`'s `## Section` / `### Q:` /
   `**A:**` structure into flat `KBEntry` records (`id` is a slug of
   `section-question`, `answerMarkdown` preserved verbatim — answers are
   fetched as-is, never paraphrased at build time).
2. **`localEmbeddingProvider.ts`** — embeds every question with
   `Xenova/all-MiniLM-L6-v2` (ONNX, quantized, runs via `@xenova/transformers`,
   no API key or per-call cost; model downloads once and caches under
   `node_modules/.cache`). Mean-pooled, normalized embeddings.
3. Output: `packages/server/src/kb/index.json` — `{ generatedAt, model,
   entries: KBEntryWithEmbedding[] }`, committed to the repo and loaded
   synchronously by the server at startup (`kb/matcher.ts`'s `loadIndex()`,
   cached in memory).

The **same** `localEmbeddingProvider` module is imported by the server at
query time, so the live user-message embedding and the KB's own embeddings
are guaranteed to come from the identical model/pooling/normalization
settings.

## 4. Backend (`packages/server`)

Fastify app (`src/index.ts`), CORS-open, no auth on the chat-facing routes
(auth only gates `/analytics/*`). Loads `.env` from the repo root via
Node's native `process.loadEnvFile` (no `dotenv` dependency).

### 4.1 Routes

| Route | Purpose |
|---|---|
| `GET /health` | Liveness check |
| `POST /query` | Main chat turn — runs `decide()`, persists a `chat_events` row, returns `QueryResponse` |
| `POST /suggest` | Live-typing "Did you mean?" chip — matches only, never mutates session state or logs an event |
| `POST /feedback` | Thumbs up/down on a bot message; negative feedback on a `closest_answer` can trigger the fallback/apology card |
| `GET /kb/entry/:id` | Deterministic KB lookup by id (starter chips / canned flows — no embedding call) |
| `POST /log/canned` | Persists a starter-chip interaction as a real `chat_events` row (so it's visible in the FAQ leaderboard) |
| `GET /analytics/kpis`, `/analytics/faq`, `/analytics/sessions`, `/analytics/sessions/:id` | Dashboard-only, gated by `requireDashboardToken` (shared-secret `x-dashboard-token` header, timing-safe compare) |

### 4.2 Matching (`src/kb/matcher.ts`)

`matchQuery(message)`:

1. Embed the raw message, cosine-similarity-rank against all KB entries
   (`scoreAgainst`).
2. If the top raw score already clears `highConfidence` (0.72), return
   immediately — no need to try correcting it.
3. Otherwise, build/reuse a **typo-correction vocabulary** (see 4.3) and try
   several corrected variants of the message, embedding each (capped at 4
   to bound latency) and keeping whichever of `[raw, ...corrected]` scores
   highest. A bad correction guess can therefore never make the result worse
   than doing nothing — only equal or better.

Results are always returned **fully sorted, best match first** — every
downstream consumer (`decide()`, `/suggest`, the clarification heuristic)
works off this same ranked list, not just the top-1.

### 4.3 Typo correction (`src/kb/typoCorrection.ts`)

Domain vocabulary is built **only from the KB's own question text** (not
answer bodies — deliberately, to avoid noise/false-positive risk). Hand-rolled
Levenshtein edit distance, no dependency.

Per word, a correction is only accepted when:
- length ≥ 3, not a stopword, not already in the vocabulary;
- edit distance to the closest vocabulary word is within a length-scaled
  tolerance (`≤5` chars → 1, longer → 2);
- **unambiguous**: the runner-up candidate's distance must be at least
  **twice** the winner's distance (`secondBest - best >= best`), not just a
  flat +1 margin.

The margin rule is distance-scaled specifically because a flat +1 margin let
real, unrelated English words slip through as "safe" distance-2 corrections
(e.g. "invite" — a word the KB never uses, only "guest" — sat at distance 2
from "invoice" with only one other vocabulary word slightly farther away,
and got silently rewritten into an unrelated invoicing answer). A distance-1
typo is safe with a smaller margin; a distance-2 "correction" needs a much
clearer gap before it's trusted.

`generateCorrectionCandidates(message, vocabulary)` returns the
**fully-combined** correction (every correctable word fixed at once) *and*
one variant per **individual** word correction — trying single-word variants
separately (not just one all-or-nothing combined string) recovers cases
where one word's fix is good but bundling it with another word's bad/uncertain
fix would have masked it.

### 4.4 Routing / decision engine (`src/routing/decide.ts`)

`decide(request)` is the core state machine. Checked roughly in this order:

1. **`/help`** trigger → `scenario: 'help'` + scope card, doesn't touch the miss counter.
2. **Deterministic amenity booking** (`amenityBookingHeuristic.ts`) — "book me
   badminton" style requests naming a known amenity get an exact templated
   redirect, without ever calling the matcher.
3. **Negative-feedback short-circuit** — if the *previous* turn was a
   `closest_answer` and this message reads as dissatisfaction
   (`negativeFeedbackHeuristic.ts`, curated keywords), skip straight to the
   fallback/apology card without calling the matcher at all.
4. Otherwise, run `matchQuery()` and branch on the top score against
   `thresholds.json`:

```
score >= highConfidence (0.72)
  └─ informational phrasing → direct_answer (Groq-generated, cacheable)
  └─ actionable phrasing    → actionable_redirect (keyword-matched deep link)

lowConfidenceFloor (0.4) <= score < highConfidence
  └─ same entry as a pending closest_answer hedge → answer directly
     (follow-up elaboration, resolves the miss streak)
  └─ fresh match with a close ambiguous competitor → clarification
     (2–3 disambiguation options, NOT a confident guess)
  └─ otherwise → closest_answer (Groq-generated hedge, never cached,
     counts as unresolved until confirmed/rejected)

score < lowConfidenceFloor
  └─ keyword-intent match (topicKeywordTagger.ts) → actionable_redirect
  └─ genuine multi-candidate toss-up (clarificationHeuristic.ts) → clarification
     (can even preempt a would-be 2nd-miss fallback)
  └─ otherwise → out_of_scope, or fallback/call-CTA on the 2nd consecutive miss
```

`phrasingHeuristic.ts` distinguishes informational ("how do I…") from
actionable/transactional ("book me…") phrasing via a small regex table — the
bot is fetch-only in v1, so actionable requests get redirected to the real
app screen rather than answered.

### 4.5 Ambiguity / clarification (`src/routing/clarificationHeuristic.ts`)

`findClarificationCandidates(results)` is the single mechanism used at
**both** the below-floor and `closest_answer`-band decision points (and by
`/suggest`, via `suggestHeuristic.ts`). A single score cutoff can't tell
"genuinely ambiguous but on-topic" from "truly unrelated" — the two ranges
overlap for this small local embedding model — so it requires **two
independent signals**:

- top score ≥ `scoreFloor` (0.3), **and**
- at least one other candidate within `scoreDelta` (0.08) of the top score.

Only when both hold does it return 2–3 disambiguation options; a single
isolated low-confidence guess is left alone. This is what stops the bot from
confidently answering the *wrong* question when the embedding match is a
genuine toss-up — the answer card's header always shows the **matched KB
question**, not the user's literal text, so an unchecked wrong pick used to
look exactly like "it answered a different question than I asked."

`suggestHeuristic.ts`'s `pickSuggestMatch()` reuses the same check to decide
whether the live "Did you mean?" chip should show anything at all —
suppressing it (returning `null`) whenever there's a close ambiguous
competitor, rather than confidently pointing at a coin-flip.

### 4.6 Answer generation (`src/routing/generateAnswer.ts` + `src/groq/groqClient.ts`)

RAG-style generation grounded in the matched KB entry's `answerMarkdown`:

- Groq chat completion (`groq-sdk`), static system prompt (`groq.json`, so
  Groq's own prompt caching applies), per-call user message built from the
  KB question/answer + the resident's literal question.
- **Cache** (`response_cache` table, keyed by `matched_entry_id`): checked
  first when `cacheable: true`. Only `direct_answer` (high-confidence) turns
  are cacheable — a `closest_answer` hedge is tied to the exact phrasing that
  produced it (it may quote the question back) and must never be reused for
  a different question on the same entry.
- **Hedge detection**: even a cacheable high-confidence match can produce a
  hedged Groq reply ("doesn't specifically address…") — match confidence
  measures topical similarity, not whether the content literally answers the
  question. A hedged response is never written to the cache, regardless of
  tier, since caching one was the original cause of a "stale hedge served
  forever" bug.
- **Never throws**: any Groq or cache failure falls back to the raw KB
  markdown (`source: 'kb_raw_fallback'`) so an outage never breaks a chat turn.
- **Follow-up elaboration**: if the prior turn was a `closest_answer` hedge
  and this turn's best match lands on the *same* entry again, the resident is
  very likely asking for the detail the hedge referenced but didn't state —
  Groq is told to answer directly instead of hedging again, and the
  miss-streak counter resets (this is treated as a resolution, not another guess).

### 4.7 Config-driven heuristics (`config/*.json`, loaded via `src/config/loadConfig.ts`)

All thresholds and curated word/keyword lists live in JSON, not hardcoded, and are
cached in memory after first read:

| File | Governs |
|---|---|
| `thresholds.json` | `highConfidence` / `mediumConfidence` / `lowConfidenceFloor` cosine-score cutoffs |
| `clarification.json` | `scoreFloor` / `scoreDelta` / `maxOptions` for the ambiguity heuristic |
| `actionable-intents.json` | Keyword → deep-link map for the below-floor actionable-redirect fallback |
| `amenity-booking.json` | Known amenities + templated booking-redirect message |
| `negative-feedback-keywords.json` | Phrases that mark a follow-up as dissatisfaction with the prior turn |
| `scope-card.json` | `/help` scope-card intro + bullet list |
| `business.json` | Fallback-card business hours + call number |
| `groq.json` | Model, temperature, max tokens, timeout, system prompt |

### 4.8 Persistence (Supabase / Postgres)

Two migrations (`supabase/migrations/`):

- **`sessions`** — one row per chat session, tracks `consecutive_out_of_scope_count`.
- **`chat_events`** — one row per turn: query text, scenario, matched entry
  + score, response text/source, latency, and dissatisfaction tracking
  (`dissatisfaction_detected` / `prior_event_id`, set when a later turn reads
  as dissatisfaction with an earlier `closest_answer`).
- **`feedback_events`** — thumbs up/down, joined to `chat_events`.
- **`response_cache`** — Groq answer cache (see 4.6), with an atomic
  `increment_response_cache_hit` RPC to avoid a select-then-update race.
- **`v_faq` view** — unions two bucketing strategies for the dashboard's FAQ
  leaderboard: matched rows bucketed by `matched_entry_id`, unmatched
  (out-of-scope/fallback) rows bucketed by normalized query text, so
  content-gap candidates are visible as distinct rows instead of collapsing
  into one NULL bucket. KB question/answer text is **not** duplicated into
  Postgres — the dashboard resolves canonical question text by joining back
  against the local KB index.

All persistence calls are **best-effort**: every write is wrapped so a
Supabase outage degrades to "no analytics logged this turn," never a broken
chat response (`/query`, `/feedback`, `/log/canned` all follow this pattern).

## 5. Frontend plugin (`packages/plugin`)

An embeddable React library (built as ES + CJS + `.d.ts` via Vite), not a
standalone app — the host app (here, `apps/demo`) imports it and supplies an
`apiBaseUrl`.

```
AskSaathiProvider (React Context + useReducer)
 ├─ owns: chat state, session id (localStorage-persisted), API client
 ├─ exposes: submitMessage / submitSuggestion / submitCannedPrompt /
 │           sendFeedback / getLiveSuggestion / open / close
 └─ AskSaathiPanel (portal-mounted full-screen takeover)
     ├─ ChatHeader
     ├─ MessageList
     │   ├─ UserBubble
     │   └─ BotBubble (scenario-dispatch rendering)
     │       ├─ ScopeCard         (scenario: help)
     │       ├─ ResponseCard      (scenario: direct_answer / closest_answer)
     │       ├─ ClarificationOptions (scenario: clarification)
     │       ├─ FallbackCard      (scenario: fallback)
     │       └─ TextBubble        (out_of_scope / actionable_redirect)
     ├─ StarterChips (canned prompts, shown only on an empty conversation)
     ├─ LiveSuggestion ("Did you mean?" chip, debounced calls to /suggest)
     └─ ChatInput (imperative focus handle via forwardRef)
```

Key architectural points:

- **State machine** (`reducer.ts`): `SUBMIT_START` atomically pushes the
  user's own message *and* a loading placeholder, and clears the input —
  there is no code path where a submitted message can be swapped for
  something else (e.g. chip text) before dispatch.
- **`ResponseCard`'s header shows the matched KB entry's canonical
  question**, not the user's literal text. This is a deliberate UI decision
  (confirming what the bot understood), but it's also why a wrong embedding
  match used to *look* like a submission bug rather than a matching bug —
  see §4.5.
- **`ClarificationOptions`** renders the 2–3 suggested questions as buttons
  (clicking one re-submits that exact KB question via `submitSuggestion`,
  same code path as a normal message) plus a 4th, visually distinct "None of
  these — let me type it" button that focuses the chat input via an
  imperative handle (`ChatInput`'s `forwardRef`/`useImperativeHandle`) rather
  than submitting anything — a discoverability affordance, since typing a
  fresh message always worked correctly regardless.
- **Follow-up context** is threaded on every request: `lastScenarioWasClosestAnswer`,
  `lastEventId`, `lastMatchedEntryId` are derived from the most recent bot
  message client-side and sent back on the next `/query` call, driving the
  server's follow-up-elaboration and dissatisfaction-attribution logic.
- **Session id** (`session.ts`) is a client-generated UUID persisted in
  `localStorage`, touched on every interaction — this is what groups turns
  into a `sessions` row server-side.
- Dependency-injection-friendly by design: every server-side effectful
  function (`matchFn`, `generateAnswerFn`, `embedFn`, cache-repo functions)
  takes an optional `deps` override, so the Vitest suite runs hermetically
  without a real Supabase/Groq/embedding call.

## 6. Apps

- **`apps/demo`** — a mock "resident app" home screen (Vite + React) that
  mounts `<AskSaathiProvider>` / `<AskSaathiPanel>` against the real backend,
  with dev-only controls for toggling the widget and light/dark theme. This
  is the primary place to manually exercise the full chat flow.
- **`apps/dashboard`** — internal analytics UI (Vite + React), calls the
  token-gated `/analytics/*` routes directly (no shared plugin code) to
  render KPIs, a scenario-mix chart, the FAQ leaderboard, and a session
  explorer with full per-turn transcripts.

## 7. Request lifecycle (a single `/query` call)

```
User types & submits
  → AskSaathiProvider.submitMessage
  → POST /query { sessionId, message, context }
  → decide()
      → matchQuery()            [local MiniLM embed + typo-correction retry]
      → clarification / actionable / negative-feedback heuristics
      → generateAnswer()        [Groq call or cache hit, else raw KB fallback]
  → route persists chat_events row (best-effort) → attaches eventId
  → QueryResponse { scenario, answer|clarification|redirect|fallback, ... }
  → reducer.SUBMIT_SUCCESS → BotBubble renders by scenario
```

## 8. Testing

Vitest, per-package (`npm test` at the root fans out via `--workspaces`).
Backend tests (`packages/server/test/`) are the most extensive — routing
decision tree, matcher (including a real-KB-vocabulary regression suite for
typo-correction edge cases), clarification/suggest heuristics, Groq
generation (cache/hedge/fallback behavior) — all hermetic via the injectable
`deps` pattern, no network or database calls.

## 9. Known gaps / deliberate non-goals

- **Fetch-only** — the bot cannot perform actions; anything actionable is
  redirected to the real app screen, never executed.
- **Synonym/word-choice gaps are not fixed by typo correction.** Edit-distance
  correction only fixes *misspellings* of words the KB already uses — if a
  resident says "invite"/"visitor"/"change"/"pay" and the KB only ever says
  "guest"/"edit"/"payment", no amount of typo correction closes that gap;
  it would require either KB vocabulary expansion or a synonym layer, and is
  explicitly out of scope for the current heuristics.
- **No vector database** — fine at ~100 KB entries; would need revisiting if
  the KB grows by orders of magnitude.
- **Dashboard auth is a single shared secret**, not a real auth system —
  acceptable for an internal ops tool, not a general-purpose access-control
  layer.

## 10. Operational note

`.env.example` at the repo root currently contains what appear to be **real,
live-looking credentials** (a Supabase service-role JWT and a Groq API key),
not placeholder values — and unlike `.env`, `.env.example` is **not**
git-ignored. If this repository is ever pushed to a remote, those values
would be committed as plaintext. Recommend replacing them with obvious
placeholders (e.g. `SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here`)
and rotating both keys if they've ever left this machine.
