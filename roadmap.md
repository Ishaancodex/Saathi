# ANACITY Chatbot Rollout: From Answers to Actions

**Product Roadmap · Conversational AI · ANACITY Platform**

A three-phase plan for a resident- and commercial-facing chatbot across ANACITY's app surfaces — starting with low-risk, read-only tasks and earning the way toward bookings and dues payment.

- **Surfaces:** Resident app · Commercial app
- **Scale:** 600,000+ units · 6,000+ communities · India & UAE
- **Design system:** ELF tokens, theme-aware per client

---

## Interaction Guardrails (apply across all phases)

1. Be upfront about using a bot and not a human.
2. Clearly tell people what tasks the bot can do — don't create false expectations.
3. Don't be overly ambitious: keep bot tasks simple. Complexity is not well handled in the limited bot interface.
4. Tolerate typos and ambiguity.
5. Allow people to interact through both free-text input and selection of links.
6. Allow sorting and filtering to let people narrow down results.
7. Save information from one task to the next.
8. Program flexibility into the bot: infer context and allow jumping forward and backward in the flow.
9. Be honest about not understanding. Offer an escape hatch — a real human, phone number, or a different interaction channel.

---

## Phase 1 — Ask & Discover

**Risk level:** Low · read-only

**Objective:** Prove the bot can hold a natural conversation and be trusted with information before it's trusted with a transaction, across both resident and commercial audiences. No writes, no money, no scheduling — fast, honest answers, with a bot identity that's upfront from message one.

### What it does
- Community details — amenities, timings, committee & facility contacts, per community *(Fetch)*
- Society/community guidelines — parking, pets, waste segregation, move-in/out rules *(Fetch)*
- FAQs — gate pass process, notices, visitor policy, general how-to *(Fetch)*
- Unit-level questions — owner/tenant info, maintenance status snapshot *(Fetch)*
- Commercial-surface FAQs — building ops, leasing office contacts, facility hours *(Fetch)*
- Correct fallback — "I can't help with that, here's how to reach the community office" *(Guardrail)*

### Why these guardrails matter most here
**Be upfront + set scope** — this is the first impression across both resident and commercial audiences; over-promising poisons trust before Phase 2 even ships.
**Typo tolerance + honest fallback** matter more than raw NLU accuracy — a bot that says "not sure, here's the office" beats a confident wrong answer, especially across a multi-lingual, multi-region base spanning India and UAE.

### Success metrics

| Metric | Target | How it's measured |
|---|---|---|
| Intent recognition accuracy | ≥ 90% | Weekly sampling of logged queries, hand-labelled against expected intent, per surface |
| Self-service containment rate | ≥ 70% | % of sessions resolved without human/community-office handoff |
| Honest fallback rate | 8–15% | Tracked as a deliberate band — near-zero signals false confidence, not skill |
| Median first-response time | < 2s | Server-side latency logs, p50 and p90, across regions |
| Resident/tenant satisfaction (CSAT) | ≥ 4.2 / 5 | Post-chat thumbs / star rating, response-weighted |
| Typo & ambiguity resolution | ≥ 80% | Adversarial NLU test suite, run pre-release and monthly across both surfaces |

**ELF note:** chat UI (bubbles, chips, carousel cards) themed via existing ELF semantic tokens so it inherits each client's `[data-theme]` automatically — no bespoke styling per community.

---

## Phase 2 — Act, Simply

**Risk level:** Medium · single-step writes

**Objective:** Move from telling to doing — only where a mistake is cheap and reversible. Single-step actions, no money changing hands, no scheduling conflicts to arbitrate. The bot carries forward whatever unit/community identity was established in Phase 1, across both resident and commercial flows.

### What it does
- Raise a service/maintenance request — single category, no vendor scheduling *(Write)*
- Check unit dues — balance, due date, downloadable invoice *(Fetch)*
- Track status of an existing ticket or request *(Fetch)*
- Pre-approve a visitor / generate a gate pass *(Write)*
- View amenity availability calendar — read-only, no booking yet *(Fetch)*
- Sort & filter ticket history, dues by month, requests by category *(Guardrail)*

### Why these guardrails matter most here
**Context persistence** — unit/community confirmed in Phase 1 should never be re-asked, even across a resident switching between chatting about a request and checking dues.
**Jump forward/backward** — someone checking dues mid-complaint should switch tasks without restarting.
**Escalation precision** — ambiguous complaint categories route to the community office rather than get force-fit into the wrong ticket type.

### Success metrics

| Metric | Target | How it's measured |
|---|---|---|
| Task completion rate | ≥ 75% | Sessions reaching a confirmed end-state ÷ sessions that start the flow |
| Backend fetch accuracy | 100% | Dues & ticket status reconciled against source-of-truth DB, sampled daily |
| Step drop-off rate | < 10% / step | Funnel analytics on multi-step flows (request category → description → submit) |
| Duplicate ticket rate | < 5% | Bot-raised tickets later re-raised manually for the same issue, within 48h |
| Context retention success | ≥ 95% | % of sessions where identity/unit from earlier turns is reused without re-asking |
| Escalation precision | ≥ 90% | Human-reviewed sample of ambiguous cases: correctly routed vs. mishandled |

**Scale note:** fetch accuracy and duplicate-ticket rate tracked per community, not just in aggregate — a 100% target across 6,000+ communities can hide pockets of bad data if only measured platform-wide.

---

## Phase 3 — Handle It End-to-End

**Risk level:** High · money & scheduling

**Objective:** The bot now touches real money and shared, contested resources — across two currencies and regulatory regimes (India and UAE). Every guardrail is load-bearing here, especially "don't be overly ambitious": scope tightly what the bot resolves alone versus where it hands off, rather than stretching a linear flow to cover every edge case.

### What it does
- Amenity & event booking — slot selection, conflict checks, confirmation, cancel/reschedule *(Write + Money)*
- Fetch & pay unit dues — gateway integration per region, receipt generation *(Money)*
- Complex service requests needing scheduling / vendor coordination *(Write)*
- Multi-task sessions — book amenity + pay dues + raise request, one thread *(Write + Money)*
- Tight scoping — payment failures and disputed edge cases hand off to the community office immediately *(Guardrail)*
- Security-reviewed payment flow, compliant per region, no card data touches the bot layer *(Guardrail)*

### Why these guardrails matter most here
**Don't be overly ambitious** — the bot resolves the common path (available slot, successful payment) crisply and hands off everything contested (refund disputes, double-booking conflicts, failed payment retries) to a human.
**Escape hatch** becomes safety-critical: a resident mid-payment needs a visible, immediate way to reach the community office if something looks wrong.

### Success metrics

| Metric | Target | How it's measured |
|---|---|---|
| Payment success rate | ≥ 99.5% | Transaction logs reconciled against payment gateway callbacks, per region, zero silent failures |
| Booking conflict rate | 0% | Double-bookings caught via reconciliation against the amenity calendar, daily |
| End-to-end completion, no human | ≥ 60% | Full booking/payment flows closed without escalation, trending up release over release |
| Ledger reconciliation accuracy | 100% | Bot-initiated payments matched line-for-line against finance records, daily, per region |
| Security / compliance incidents | 0 | Logged via security review + post-incident audit, tracked continuously across India & UAE |
| Cost per transaction vs. human channel | ≥ 40% ↓ | Blended support cost comparison, bot-assisted vs. community-office baseline |

**Regional note:** India and UAE run on different payment rails and compliance regimes — Phase 3 ships region by region rather than as a single global cutover, starting with whichever region has the cleaner gateway integration already live.

---

*ANACITY by ANAROCK · Conversational AI*
*Phased rollout: read-only → low-risk writes → money & scheduling*
