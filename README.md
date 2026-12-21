# Ask Saathi

**Ask Saathi** is a help-desk chatbot for the ANACITY residential-society app. Residents ask questions in plain language ("how do I pre-approve a guest?"). The bot finds the matching help-guide entry, phrases a grounded answer, and logs every turn for an internal analytics dashboard.

It is **fetch-only (read-only)** in v1. It explains how to do things and redirects to the right app screen for actions. It never performs transactions.

> Deep dive: [`architecture.md`](architecture.md) · Product plan: [`roadmap.md`](roadmap.md) · Content source: [`helpguide.md`](helpguide.md)

---

## Table of contents

1. [How it works at a glance](#1-how-it-works-at-a-glance)
2. [Repository layout](#2-repository-layout)
3. [Offline: building the knowledge base](#3-offline-building-the-knowledge-base)
4. [Online: life of a chat turn](#4-online-life-of-a-chat-turn)
5. [Decision engine](#5-decision-engine)
6. [Current capabilities](#6-current-capabilities)
7. [Frontend plugin](#7-frontend-plugin)
8. [Analytics and persistence](#8-analytics-and-persistence)
9. [Configuration](#9-configuration)
10. [Getting started](#10-getting-started)
11. [Known limitations](#11-known-limitations)

---

## 1. How it works at a glance

```mermaid
flowchart LR
    subgraph Host["Host app (apps/demo)"]
        W["packages/plugin<br/>AskSaathiProvider + Panel"]
    end

    subgraph Server["Fastify server (packages/server)"]
        R["/query · /suggest · /feedback<br/>/kb/entry/:id · /log/canned"]
        D["decide()<br/>routing engine"]
        M["matcher<br/>MiniLM embeddings + typo correction"]
        G["generateAnswer()<br/>RAG phrasing"]
        A["/analytics/*<br/>token-gated"]
    end

    KB[("kb/index.json<br/>pre-embedded KB")]
    GROQ["Groq API<br/>Llama"]
    DB[("Supabase Postgres<br/>sessions · chat_events<br/>feedback_events · response_cache")]
    DASH["apps/dashboard<br/>internal analytics UI"]

    W -- HTTP --> R
    R --> D
    D --> M
    M --- KB
    D --> G
    G -- HTTPS --> GROQ
    G <--> DB
    R -- best-effort log --> DB
    DASH -- x-dashboard-token --> A
    A --> DB
```

The same flow as plain text:

```
┌──────────────────────┐        ┌─────────────────────────────────────┐
│  Host app (demo)     │        │  Fastify server (packages/server)   │
│  packages/plugin     │  HTTP  │                                     │
│  <AskSaathiProvider> ├───────▶│  /query /suggest /feedback          │
│  <AskSaathiPanel>    │        │  /kb/entry/:id /log/canned          │
└──────────────────────┘        │  /analytics/*  (token-gated)        │
                                └───────┬──────────────┬──────────────┘
                                        │              │
                       local, in-process│              │ HTTPS
                       MiniLM embeddings│              ▼
                       + KB index.json  │         Groq API (Llama)
                                        ▼         answer phrasing
                             ┌──────────────────────┐
                             │ Supabase (Postgres)  │
                             │ sessions, chat_events│
                             │ feedback_events,     │
                             │ response_cache       │
                             └──────────────────────┘
```

**Key design choices**

- **Retrieval is local.** There is no vector database and no LLM call in the retrieval path. The server embeds the message with a local MiniLM model and compares it to every KB entry by cosine similarity. This is fast and free at about 100 entries.
- **Groq only phrases the answer.** It is given the matched KB answer and the resident's question. If Groq is down, the bot falls back to the raw KB markdown, so a chat turn never fails.
- **One source of truth.** All content comes from `helpguide.md`, which is parsed and embedded offline.
- **Analytics never block chat.** Every Supabase write is best-effort. An outage means "not logged," never "broken reply."

---

## 2. Repository layout

npm workspaces (`packages/*`, `apps/*`):

| Path | Role |
|---|---|
| `packages/shared-types` | Pure TypeScript types shared by every package (no runtime code) |
| `packages/kb-pipeline` | Offline: parses `helpguide.md`, generates embeddings, writes `index.json` |
| `packages/server` | Fastify API: matching, routing/decision logic, Groq, Supabase, analytics |
| `packages/plugin` | Embeddable React chat widget (ES + CJS + `.d.ts`) |
| `apps/demo` | Vite app that mounts the plugin on a mock resident-app home screen |
| `apps/dashboard` | Vite app: internal analytics UI over the token-gated `/analytics/*` routes |
| `supabase/migrations` | Postgres schema (`0001_init`, `0002_response_cache`) |
| `helpguide/` | Source PowerPoint/Word user manuals the help guide was written from |

---

## 3. Offline: building the knowledge base

Run with `npm run kb:build`. It is not part of the request path.

```mermaid
flowchart LR
    H["helpguide.md<br/>## Section / ### Q: / **A:**"] --> P["parseHelpguide.ts<br/>flat KBEntry records"]
    P --> E["localEmbeddingProvider.ts<br/>Xenova/all-MiniLM-L6-v2<br/>ONNX, quantized, normalized"]
    E --> I[("packages/server/src/kb/index.json<br/>generatedAt, model, entries[]")]
    I -. "loaded once at startup" .-> S["server matcher"]
```

1. **Parse.** Each `### Q:` becomes an entry. Its `id` is a slug of `section-question`, and `answerMarkdown` is kept verbatim.
2. **Embed.** Every question is embedded locally. The model needs no API key and costs nothing per call.
3. **Ship.** The result is committed as `index.json` and loaded into memory at server start.

The server imports the same embedding module at query time. User messages and KB entries therefore always use identical model, pooling and normalization settings.

---

## 4. Online: life of a chat turn

```mermaid
sequenceDiagram
    autonumber
    actor U as Resident
    participant P as Plugin (React)
    participant S as Server /query
    participant D as decide()
    participant M as matchQuery()
    participant G as generateAnswer()
    participant C as response_cache
    participant Q as Groq
    participant DB as Supabase

    U->>P: types a message
    P->>S: POST /query {sessionId, message, context}
    S->>D: decide(request)
    D->>M: embed + rank KB (typo-retry if weak)
    M-->>D: ranked matches
    D->>G: generate (if answer needed)
    G->>C: cache lookup (direct_answer only)
    alt cache hit
        C-->>G: cached text
    else miss
        G->>Q: grounded RAG prompt
        Q-->>G: phrased answer
        G--)C: store if not hedged
    end
    G-->>D: answer (or raw KB markdown on failure)
    D-->>S: scenario + payload
    S--)DB: log chat_events row (best-effort)
    S-->>P: QueryResponse {scenario, eventId, ...}
    P-->>U: renders the card for that scenario
```

`context` carries `lastScenarioWasClosestAnswer`, `lastEventId` and `lastMatchedEntryId`. These drive follow-up elaboration and dissatisfaction tracking.

### Matching (`kb/matcher.ts`)

1. Embed the message and rank all KB entries by cosine similarity.
2. If the top score is at least `0.72` (high confidence), return it.
3. Otherwise build a typo-correction vocabulary from the KB's own question text. Try up to 4 corrected variants and keep the best of `[raw, ...corrected]`. A bad correction can never make the result worse.

Typo correction uses a hand-rolled Levenshtein distance. A fix is accepted only when the edit distance is within a length-scaled tolerance and the match is unambiguous (the runner-up must be at least twice as far away).

---

## 5. Decision engine

`decide()` in `routing/decide.ts` is the core state machine. Checks run in this order:

```mermaid
flowchart TD
    Start(["incoming message"]) --> Help{"/help ?"}
    Help -- yes --> ScopeCard["scenario: help<br/>scope card"]
    Help -- no --> Amen{"names a known amenity<br/>+ booking phrasing?"}
    Amen -- yes --> AmenOut["templated booking redirect<br/>(no matcher call)"]
    Amen -- no --> Neg{"prev turn = closest_answer<br/>AND message reads as dissatisfied?"}
    Neg -- yes --> Fallback["fallback / apology card<br/>(no matcher call)"]
    Neg -- no --> Match["matchQuery()"]
    Match --> Score{"top score"}

    Score -- ">= 0.72" --> Phr{"phrasing"}
    Phr -- informational --> Direct["direct_answer<br/>Groq-phrased, cacheable"]
    Phr -- actionable --> Redir1["actionable_redirect<br/>deep link"]

    Score -- "0.40 – 0.72" --> Band{"situation"}
    Band -- "same entry as pending hedge" --> Direct2["answer directly<br/>(resets miss streak)"]
    Band -- "close ambiguous competitor" --> Clar1["clarification<br/>2–3 options"]
    Band -- otherwise --> Closest["closest_answer<br/>hedged, never cached"]

    Score -- "< 0.40" --> Low{"situation"}
    Low -- "keyword intent match" --> Redir2["actionable_redirect"]
    Low -- "genuine toss-up" --> Clar2["clarification"]
    Low -- otherwise --> OOS["out_of_scope<br/>or fallback on 2nd consecutive miss"]
```

### Response scenarios

| Scenario | When | What the resident sees |
|---|---|---|
| `help` | `/help` | Scope card listing what the bot can do |
| `direct_answer` | High-confidence informational match | Grounded answer card |
| `closest_answer` | Medium confidence | Hedged "closest I found" answer, with thumbs feedback |
| `clarification` | Two or three near-equal candidates | Tappable options plus "None of these — let me type it" |
| `actionable_redirect` | Transactional intent ("book me…", "pay my bill") | Link to the right app screen |
| `fallback` | Second consecutive miss, or negative feedback | Apology card with business hours and a call number |
| `out_of_scope` | Nothing relevant | Honest "I can't help with that" |

### Ambiguity handling

`clarificationHeuristic.ts` offers options only when **both** signals hold: the top score is at least `0.3`, and another candidate is within `0.08` of it. A single weak guess is left alone, and a coin-flip is never answered confidently. The live "Did you mean?" chip (`/suggest`) reuses the same check and stays hidden when the match is a toss-up.

### Answer generation

- Static system prompt (`groq.json`), so Groq's prompt caching applies. Each call adds the KB question and answer plus the resident's literal question.
- **Cache:** only high-confidence `direct_answer` turns are cached, keyed by matched entry. Hedged replies are never cached.
- **Follow-up elaboration:** if a hedge is followed by a match on the same entry, Groq is told to answer directly, and the miss streak resets.
- **Never throws:** any Groq or cache failure falls back to the raw KB markdown.

---

## 6. Current capabilities

**Answering**
- Natural-language Q&A over the ANACITY help guide: payments, invoices, visitors and guest pre-approval, move-in/out, facility bookings, holiday homes, vehicles, notices, complaints and requests, profile and members, community and unit switching, and more.
- Answers are grounded in KB content, not free-form generation.
- Raw KB markdown fallback when Groq is unavailable.

**Understanding**
- Local semantic search (MiniLM) with no per-query embedding cost.
- Typo tolerance via domain-vocabulary Levenshtein correction.
- Informational vs. actionable phrasing detection.
- Disambiguation when two or more answers are equally plausible.
- Follow-up awareness: elaboration after a hedge, and detection of dissatisfaction.

**Guardrails**
- Fetch-only: actions are redirected to the real app screen, never executed.
- Deterministic amenity-booking redirect.
- `/help` scope card so residents know what the bot can do.
- Honest fallback with business hours and a call number after repeated misses.

**UX (plugin)**
- Embeddable React panel with starter chips, live "Did you mean?" suggestions and thumbs up/down feedback.
- Light and dark themes.
- Session persistence in `localStorage`.

**Operations**
- Every turn is logged: scenario, matched entry, score, latency, source.
- Internal dashboard: KPIs, scenario mix, FAQ leaderboard (including content-gap candidates) and a session explorer with full transcripts.
- Hermetic Vitest suite using injectable dependencies (no network or database).

---

## 7. Frontend plugin

```
AskSaathiProvider  (React Context + useReducer; session id; API client)
 └─ AskSaathiPanel (portal-mounted, full-screen)
     ├─ ChatHeader
     ├─ MessageList
     │   ├─ UserBubble
     │   └─ BotBubble  → dispatches on scenario
     │       ├─ ScopeCard            (help)
     │       ├─ ResponseCard         (direct_answer / closest_answer)
     │       ├─ ClarificationOptions (clarification)
     │       ├─ FallbackCard         (fallback)
     │       └─ TextBubble           (out_of_scope / actionable_redirect)
     ├─ StarterChips      (empty conversation only)
     ├─ LiveSuggestion    ("Did you mean?", debounced /suggest)
     └─ ChatInput
```

- The reducer pushes the user message and a loading placeholder atomically on `SUBMIT_START`.
- `ResponseCard` shows the **matched KB question** as its header, so residents see what the bot understood.
- Starter chips use `GET /kb/entry/:id` (no embedding call) and `POST /log/canned`, so they still show up in analytics.

See [`packages/plugin/README.md`](packages/plugin/README.md) for embedding instructions.

---

## 8. Analytics and persistence

```mermaid
erDiagram
    sessions ||--o{ chat_events : has
    chat_events ||--o{ feedback_events : "rated by"
    chat_events ||--o| chat_events : "prior_event_id"
    response_cache }o--|| chat_events : "serves"

    sessions { uuid id  int consecutive_out_of_scope_count }
    chat_events { uuid id  text query  text scenario  text matched_entry_id  float score  int latency_ms  bool dissatisfaction_detected  uuid prior_event_id }
    feedback_events { uuid id  uuid chat_event_id  text rating }
    response_cache { text matched_entry_id  text response  int hit_count }
```

The diagram is schematic. The exact columns are in [`supabase/migrations`](supabase/migrations).

- The `v_faq` view buckets matched turns by entry and unmatched turns by normalized query text, so content gaps appear as their own rows.
- KB text is not duplicated in Postgres. The dashboard resolves question text from the local KB index.
- `/analytics/*` is gated by a shared-secret `x-dashboard-token` header (timing-safe comparison).

---

## 9. Configuration

Behaviour is tuned in `packages/server/config/*.json`, not in code:

| File | Governs |
|---|---|
| `thresholds.json` | Confidence cutoffs (`highConfidence` 0.72, `lowConfidenceFloor` 0.4) |
| `clarification.json` | Ambiguity `scoreFloor`, `scoreDelta`, `maxOptions` |
| `actionable-intents.json` | Keyword → deep-link map |
| `amenity-booking.json` | Known amenities and redirect template |
| `negative-feedback-keywords.json` | Phrases that signal dissatisfaction |
| `scope-card.json` | `/help` card content |
| `business.json` | Business hours and call number |
| `groq.json` | Model, temperature, max tokens, timeout, system prompt |

Environment variables (a `.env` at the repo root): Supabase URL and service-role key, `GROQ_API_KEY`, and a dashboard access token. **Never commit real values.**

---

## 10. Getting started

```bash
npm install

npm run kb:build        # (re)generate packages/server/src/kb/index.json from helpguide.md
npm run dev:server      # Fastify API
npm run dev:demo        # demo resident app with the chat widget
npm run dev:dashboard   # internal analytics UI

npm test                # Vitest across all workspaces
npm run build
```

Apply the SQL in `supabase/migrations/` to your Supabase project before running the server with persistence.

---

## 11. Known limitations

- **Fetch-only.** The bot cannot perform actions. It redirects to the app.
- **Synonyms are not handled.** Typo correction fixes misspellings of words the KB already uses. If residents say "invite" and the KB says "guest", the gap needs KB vocabulary expansion or a synonym layer.
- **No vector database.** Linear scan is fine at about 100 entries and would need rework at orders of magnitude more.
- **Dashboard auth is a single shared secret.** That suits an internal tool, not general access control.
- **Roadmap items** such as transactions, unit-level data and commercial surfaces are planned in [`roadmap.md`](roadmap.md), not built.
