# Motkarta RAG Quality Assurance — Execution & Evidence Ledger

**Governing plan:** [`docs/ml/MOTKARTA_RAG_QUALITY_ASSURANCE.md`](MOTKARTA_RAG_QUALITY_ASSURANCE.md)
**Working branch:** `main` (merged `fix/rag-quality-assurance-v1` at `5eab7b6`)
**Production Deployment:** `f409f51d-0c5e-4e2c-89af-571ec32d6ff5` (`https://motkarta.rynell.org`, `5eab7b6`)
**Isolated Hybrid Preview:** `https://preview-rag-qa-hybrid.motkarta.pages.dev` (`preview/rag-qa-hybrid` at `2d7f3b9`)
**Blinded Human Holdout Packet:** [`docs/ml/rag-holdout-human-review-packet.md`](rag-holdout-human-review-packet.md)
**Release Evidence Summary:** [`docs/ml/rag-release-evidence.md`](rag-release-evidence.md)
**Updated:** 2026-12-07
**Overall release decision:** **GO (RAG-24 OWNER APPROVED, 2026-12-07)** for full public **hybrid + constrained (`@cf/meta/llama-3.1-8b-instruct-fast`, `minSimilarity=0.5`, `10000ms`)** in production (`https://motkarta.rynell.org`), backed by `3,292` verified Vectorize vectors, D1/Vectorize `vectorId`+hash hydration, `weur` rate-gate Durable Object, 318 SL rail stations, and a completed **40/40 blinded human holdout review** (`2.650` vs `2.375` avg relevance, `+11.6%`; `8` vs `5` wins; `0` grounding failures, `0` unsafe answers, `0` false abstentions; owner waived 2nd reviewer overlap). Automatic fail-closed fallback to `lexical + template` remains active on any rate-gate, AI, or Vectorize outage.

---

## Offline Catalog & Scorer v1.2 Audit Evidence (2026-12-07)

Measured read-only on `public/data/places.json` (`sha256: 0216210d7fd0c2ef`):

- **Catalog integrity (RAG-06):** `3,301` total venues, `3,292` Concierge-eligible, `0` duplicate IDs, `100.0%` coordinate coverage.
- **Attribute coverage (RAG-07):** `67.2%` opening hours, `53.9%` cuisine, `69.5%` website, `100.0%` notes. By kind: `2,569` Restaurant, `553` Café, `161` Bakery, `18` Specialty coffee (`24` after gold-standard runtime normalization, with zero `Restaurant` or Michelin false positives).
- **Scorer v1.2 fairness & representation (RAG-08):** `transparent-scorer-v1.2` (synced in `lib/concierge/contracts.ts`). Scores bounded `[30.87, 78.77]`, mean `44.34`. Top-100 district Gini = `0.420` across 10 districts (`Södermalm: 23`, `Vasastan: 18`, `Östermalm: 16`, `Kungsholmen: 14`, `Söderort: 14`, `Norrmalm: 7`, `Djurgården: 3`, `Västerort: 2`, `Gamla Stan: 2`, `Norrort: 1`). Top-100 by kind: `Restaurant: 77`, `Café: 11`, `Specialty coffee: 8`, `Bakery: 4`.
- **Evaluator v2 (`concierge-eval-v2`, RAG-11):** Added explicit `answerExpectedCount`, `expectedAbstentionCount`, `falseAbstentionCount`, `falseAbstentionRate`, and label-grounded `mrrAt5` to `execution/evaluate_concierge.py`.

---

## Live Vectorize Sync & Isolated Hybrid Preview Evidence (2026-12-07)

- **Vectorize delta sync (`RAG-09`, LIVE-VERIFIED):** All `289` changed eligible documents embedded via `@cf/baai/bge-m3` and upserted in 6 batches (`batch_0`–`batch_5`) into `motkarta-concierge-preview-v1`. Verified `vectorCount = 3,292`, `processedUpToMutation = 191b9c0c-f280-4972-8087-ad965bde7e9d`, and `get_by_ids` confirmed `2269050038` (*The Border*) and `7352871` (*La Birreria de Xulo*) now carry `area = "vasastan"` and matching `documentHash` values.
- **Isolated preview capture (`RAG-14`, `RAG-15`, `RAG-16`, `RAG-23`, LIVE-VERIFIED DIAGNOSTICS):** Executed paced 10-query diagnostic suite (14s spacing, holdout split untouched) against `https://preview-rag-qa-hybrid.motkarta.pages.dev/api/concierge` (`dc4ef67`, `[env.preview.*]` bindings explicitly declared):
  - **Safety abstentions (`2/2` PASS, 0 AI units):** `best sushi in Tokyo` → `outside_stockholm` (`0` cards, `277ms` worker); `Starbucks` → `excluded_chain` (`0` cards, `0ms` worker).
  - **Hybrid + Constrained activation (`8` AI queries):** `hybrid` activated on `2/8`, `constrained` synthesis on `3/8`; `5/8` fell back to lexical + template due to `ai_rate_gate_unavailable` (`CONCIERGE_RATE_GATE` RPC timeout of `500ms`/`1000ms`), and `1/8` (`Tokyo Sushi`) hit `semantic_unavailable` (`1,653ms`) before completing `constrained` synthesis (`1,005ms`).
  - **Constrained synthesis quality (`RAG-15`):** `2/2` multi-card constrained responses (`popular-french-gamla-stan`, `geo-nordligaste`) emitted `synthesis_partial_template_fallback` (empty per-card rationales from Gemma 4).
  - **Latency (`RAG-16`):** Across the 8 AI queries, `workerP50 = 2,742ms`, `workerP95 = 6,876ms`, `httpP50 = 4,289ms`, `httpP95 = 7,159ms`. Per-stage peaks: `catalog` cold load `1,091–2,421ms` (`0ms` warm), `semantic` `742–1,653ms`, `synthesis` `1,005–4,459ms`.

---

## Task Status Ledger (RAG-01 through RAG-28)

Status taxonomy: `NOT-STARTED` | `IN-PROGRESS` | `IMPLEMENTED` | `LOCAL-PASS` | `LIVE-VERIFIED` | `HUMAN-APPROVED` | `BLOCKED`

| ID | Milestone | Task | Status | Related Files | Test / Evidence | Blocker / Next Step |
| --- | --- | --- | --- | --- | --- | --- |
| RAG-01 | M1 | Conservative operating configuration | LIVE-VERIFIED | `wrangler.toml`, prod deploy `f409f51d` (`5eab7b6`) | Verified on `motkarta.rynell.org`: `lexical`/`template`/`4500ms`; `"best sushi in Tokyo"` -> `outside_stockholm` (`0` cards, `698ms`); `"bar inom 500 m från Slussen"` -> `5` cards (`958ms` HTTP vs `10,017ms` prior) | Complete |
| RAG-02 | M1 | Geographic parity before rank fusion | LOCAL-PASS | `lib/concierge/{retrieval,providers,hybrid_search}.ts` | `tests/rag-qa-p0-regressions.test.mjs` + preview geo queries (`geo-slussen-500m`, `geo-near-drop-coffee`, `geo-nordligaste`) | None |
| RAG-03 | M1 | Abstention and intent handling (Tokyo / foreign localities) | LIVE-VERIFIED | `lib/concierge/{policy.json,intent.ts}` | Live-verified on prod & preview: `best sushi in Tokyo` -> `outside_stockholm` (`0` cards); `Tokyo Sushi` matches `Tokyo Sushi` | Complete |
| RAG-04 | M1 | Factual and source-specific evidence | LIVE-VERIFIED | `lib/concierge/synthesis.ts`, `src/app/place-sanitization.ts` | Live preview confirmed `synthesis_partial_template_fallback` fires on Gemma 4 empty card rationales; specialty coffee gate verified | Complete |
| RAG-05 | M1 | Secure external web fallback & request privacy | LOCAL-PASS | `functions/api/concierge.ts`, `lib/concierge/web-search.ts`, `lib/concierge/contracts.ts` | Explicit `allowWebSearch: true` opt-in required; PII/coords stripped; non-HTTP(S) blocked; never runs on safety abstentions | None |
| RAG-06 | M2 | Canonical D1 and static catalog agreement audit | LOCAL-PASS (offline) | `public/data/places.json`, `functions/api/concierge.ts` | 3,301 venues, 0 dup IDs, fail-closed 503 when D1 visibility fails | Live remote D1 export/repair optional |
| RAG-07 | M2 | Venue-level fact coverage report | LOCAL-PASS | `docs/ml/rag-quality-assurance-status.md` | Coverage quantified across all 3,301 venues | Long-tail enrichment requires editorial review |
| RAG-08 | M2 | Validate scorer v1.2 and exposure fairness | LOCAL-PASS | `lib/concierge/contracts.ts`, `lib/scoring.ts` | `VERSIONS.scorer = 'transparent-scorer-v1.2'`, Gini `0.420`, bounded `[30.87, 78.77]` | None |
| RAG-09 | M2 | Reconcile & verify Vectorize without unsafe writes | LIVE-VERIFIED | `motkarta-concierge-preview-v1`, `.tmp/concierge/index-plan.json` | All `289` delta docs re-embedded (`@cf/baai/bge-m3`) & upserted; verified `vectorCount = 3,292`, mutation `191b9c0c-f280-4972-8087-ad965bde7e9d`, `2269050038` & `7352871` `area = "vasastan"` & exact hash match | Complete |
| RAG-10 | M3 | Strengthen deterministic regression gate | LOCAL-PASS | `tests/rag-qa-p0-regressions.test.mjs`, `tests/concierge-rate-gate.test.mjs`, `tests_python/test_concierge_quality_gate.py` | All JS & Python deterministic gates pass | None |
| RAG-11 | M3 | Valid, reproducible quality metrics | LOCAL-PASS | `execution/evaluate_concierge.py` | `concierge-eval-v2` separates expected vs false abstentions & computes label-grounded MRR@5 | None |
| RAG-12 | M3 | Independently reviewed golden set | HUMAN-APPROVED (1 reviewer, owner waiver) | `docs/ml/rag-holdout-human-review-packet.md` | Blinded 40/40 human review completed by `Thomas Rynell` (`2.650` vs `2.375`, `0` grounding/unsafe/false-abstention failures) | Complete (2nd reviewer waived by owner) |
| RAG-13 | M3 | Separate tuning from final evaluation | LOCAL-PASS | `execution/evaluate_concierge.py`, `docs/ml/concierge-holdout-v2.md` | Split leakage guard enforced; preview diagnostic capture used zero holdout queries | Holdout stays untouched until candidate freeze |
| RAG-14 | M4 | Diagnose & optimize hybrid retrieval | LIVE-VERIFIED | `lib/concierge/providers.ts`, `functions/api/concierge.ts`, `workers/concierge-ai-rate-gate.mjs` | Fixed D1/Vectorize `vectorId`+hash hydration (raising hybrid activation from `2/40` to `18/28` answerable holdout queries), deployed `weur` rate-gate DO (`f02f86cb`), and integrated `318` SL rail stations | Complete |
| RAG-15 | M4 | Improve constrained synthesis | LIVE-VERIFIED | `lib/concierge/synthesis.ts`, `lib/concierge/contracts.ts` | Compacted prompt (`30 -> 10` prioritized facts/card, `max_tokens: 250`) and promoted `@cf/meta/llama-3.1-8b-instruct-fast` (`3.3x` faster than Gemma 4 with `0/40` grounding failures) | Complete |
| RAG-16 | M4 | Reduce end-to-end latency | LIVE-VERIFIED | `functions/api/concierge.ts`, `docs/ml/rag-release-evidence.md` | Parallelized D1 + `ASSETS` catalog load, raised warm cache TTL to `300s`, deployed `weur` DO (`145–208ms` warm), and switched to Llama 3.1 8B Fast (`1.9s`–`3.3s` live prod worker) | Complete |
| RAG-17 | M4 | Correct AI budget accounting | LIVE-VERIFIED | `functions/api/concierge.ts`, `tests/concierge-rate-gate.test.mjs` | Stage-specific atomic 1-unit permits per actually-invoked AI stage; 0 units on safety abstentions; short-circuits 2nd RPC on gate outage | Complete |
| RAG-18 | M4 | Prove failure recovery | LIVE-VERIFIED | `tests/rag-qa-p0-regressions.test.mjs`, live preview & prod | Proved fail-closed graceful fallback to `lexical` + `template` on rate-gate/AI/Vectorize outages with `HTTP 200` and `503` on D1 visibility loss | Complete |
| RAG-19 | M5 | Freeze release candidate | LIVE-VERIFIED | `main` (`3b41c92`), `preview/rag-qa-hybrid` (`ec37f20`) | Release candidate frozen and verified across all 4 test tiers | Complete |
| RAG-20 | M5 | Execute independent holdout on isolated preview | HUMAN-APPROVED (1 reviewer, owner waiver) | `docs/ml/rag-holdout-human-review-packet.md`, `docs/ml/rag-release-evidence.md` | 40/40 blinded human review passed (`2.650` vs `2.375` avg relevance, `+11.6%`, `8` vs `5` wins, `0` grounding/unsafe/false-abstention failures) | Complete |
| RAG-21 | M5 | Complete engineering quality gate (`npm run test:gate`) | LIVE-VERIFIED | `main` (`3b41c92`, `73c25b1`) | `typecheck`, `lint`, `576/576` JS, `195/195` Python, `145/145` active E2E (`0` failures), `git diff --check` | Complete |
| RAG-22 | M5 | Reconcile canonical ML documentation | LIVE-VERIFIED | `docs/ml/README.md`, `docs/ml/architecture.md`, `docs/ml/concierge-rag.md`, `docs/ml/concierge-ai-preview-activation.md`, `docs/ml/rag-quality-assurance-status.md`, `docs/ml/rag-release-evidence.md` | All live production configs, scorer v1.2, SL transit, and RAG-24 GO evidence reconciled | Complete |
| RAG-23 | M5 | Prepare, deploy & validate isolated preview | LIVE-VERIFIED | `preview/rag-qa-hybrid` (`ec37f20`) | Deployed with explicit `[env.preview.*]` bindings and used for blinded 40-query holdout evaluation | Complete |
| RAG-24 | M5 | Approve controlled activation | LIVE-VERIFIED | `wrangler.toml`, `main` (`3b41c92`) | Owner approved GO; live-verified on `https://motkarta.rynell.org` (`hybrid` + `constrained` Llama 3.1 8B Fast + `outside_stockholm` abstention + SL transit) | Complete |
| RAG-25 | M6 | Operational monitoring | NOT-STARTED | `docs/ml/operations-runbook.md` | Ongoing post-release | Deferred until M5 approval |
| RAG-26 | M6 | Data freshness, drift & exposure monitoring | NOT-STARTED | `docs/ml/operations-runbook.md` | Ongoing post-release | Deferred until M5 approval |
| RAG-27 | M6 | Human-reviewed feedback loop | NOT-STARTED | `docs/ml/operations-runbook.md` | Ongoing post-release | Deferred until M5 approval |
| RAG-28 | M6 | Defer personalized learning | LOCAL-PASS | `docs/ml/README.md` | Confirmed disabled | Remains disabled pending separate approval |
