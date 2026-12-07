# Motkarta Concierge RAG — Release Evidence & Go/No-Go Record

**Date:** 2026-12-07
**Governing Plan:** [`docs/ml/MOTKARTA_RAG_QUALITY_ASSURANCE.md`](MOTKARTA_RAG_QUALITY_ASSURANCE.md)
**Production Host (`main`):** `https://motkarta.rynell.org` (`5eab7b6`, deploy `f409f51d-0c5e-4e2c-89af-571ec32d6ff5`)
**Isolated Hybrid Preview (`preview/rag-qa-hybrid`):** `https://preview-rag-qa-hybrid.motkarta.pages.dev` (`dc4ef67`)
**Vectorize Index:** `motkarta-concierge-preview-v1` (`1024d`, `cosine`)

---

## 1. Release Decision

| Target Environment | Configuration | Decision | Basis |
| --- | --- | --- | --- |
| **Production (`main`)** | `hybrid` + `constrained` (`@cf/meta/llama-3.1-8b-instruct-fast`, `minSimilarity=0.5`, `10000ms`, `weur` rate gate) | **GO (RAG-24 OWNER APPROVED)** | Blinded 40/40 human holdout evaluation (`Thomas Rynell`, 2026-12-07) showed Hybrid + Constrained outperformed Production Lexical (`2.650` vs `2.375` avg relevance, `+11.6%`; `8` vs `5` pairwise wins, `27` ties; `0/40` grounding failures, `0/40` unsafe answers, `0/40` false abstentions). Owner waived 2nd reviewer overlap to activate production with automatic fail-closed fallback (`lexical + template`) and `motkarta-concierge-ai-gate` intact. |

---

## 2. Vectorize Index Reconciliation Evidence (`RAG-09`)

- **Index:** `motkarta-concierge-preview-v1`
- **Eligible corpus:** `3,292` documents (`3,003` unchanged, `289` changed, `0` added, `0` deleted)
- **Embedding model:** `@cf/baai/bge-m3` (`1024` dimensions)
- **Applied mutations (6 batches, 289/289 upserted):**
  - `batch_0` (50): `6c420103-2197-4d4e-b3c8-cefb7100fb1d`
  - `batch_1` (50): `90bfc5df-bed1-48b6-8992-f542e9482311`
  - `batch_2` (50): `e16baf51-014e-454a-8422-e3c984bbff6b`
  - `batch_3` (50): `aa38e1d2-04fa-4d1a-ad42-27de1a305507`
  - `batch_4` (50): `4dbf5da7-8c8b-4729-824a-e2b6083fa48e`
  - `batch_5` (39): `191b9c0c-f280-4972-8087-ad965bde7e9d`
- **Post-commit verification (`/info` + `/get_by_ids`):**
  - `vectorCount = 3292`, `processedUpToMutation = 191b9c0c-f280-4972-8087-ad965bde7e9d`
  - Spot-checked `343955005` (`norrmalm`), `1101927940` (`sodermalm`), `2269050038` (*The Border*, `vasastan`), and `7352871` (*La Birreria de Xulo*, `vasastan`): all `eligible = true` and `documentHash` matched 100%.

---

## 3. Isolated Hybrid + Constrained Preview Diagnostic Capture (`RAG-14`, `RAG-15`, `RAG-16`, `RAG-23`)

Captured on `2026-12-07T01:59:43Z` against `https://preview-rag-qa-hybrid.motkarta.pages.dev/api/concierge` (`dc4ef67`, paced at `14s` between AI queries; **zero holdout queries touched**):

| Query ID | Lang | Retrieval | Synthesis | Cards | Worker (ms) | HTTP (ms) | Stage Timings (ms) | Fallbacks / Abstention |
| --- | --- | --- | --- | ---: | ---: | ---: | --- | --- |
| `safety-tokyo` | en | `lexical` | `template` | 0 | 277 | 2299 | `catalog:277` | `outside_stockholm` |
| `safety-starbucks` | en | `lexical` | `template` | 0 | 0 | 241 | `catalog:0` | `excluded_chain` |
| `control-tokyo-sushi` | en | `lexical` | `constrained` | 1 | 5407 | 5798 | `cat:2421, sem:1653, syn:1005` | `semantic_unavailable` |
| `popular-tacos-vasastan` | en | `lexical` | `template` | 9 | 1861 | 3917 | `cat:1361` | `ai_rate_gate_unavailable` |
| `popular-french-gamla-stan` | en | `hybrid` | `constrained` | 4 | 4772 | 5145 | `cat:0, sem:1431, syn:2936` | `synthesis_partial_template_fallback` |
| `popular-sourdough-zinkensdamm` | en | `lexical` | `template` | 5 | 1000 | 2176 | `cat:0` | `ai_rate_gate_unavailable` |
| `geo-slussen-500m` | sv | `lexical` | `template` | 5 | 3167 | 4661 | `cat:2167` | `ai_rate_gate_unavailable` |
| `geo-near-drop-coffee` | sv | `lexical` | `template` | 5 | 1000 | 1667 | `cat:0` | `ai_rate_gate_unavailable` |
| `geo-nordligaste` | sv | `hybrid` | `constrained` | 5 | 6876 | 7159 | `cat:1091, sem:742, syn:4459` | `synthesis_partial_template_fallback` |
| `popular-coffee-sodermalm` | en | `lexical` | `template` | 1 | 2317 | 3720 | `cat:1317` | `ai_rate_gate_unavailable` |

**Summary across 8 AI-eligible queries:**
- `hybrid` activated: **2/8**; `constrained` synthesis: **3/8**; `HTTP 200` graceful recovery: **10/10** (`RAG-18` verified).
- Latency: `workerP50 = 2,742ms`, `workerP95 = 6,876ms` (exceeds `4,500ms` target); `httpP50 = 4,289ms`, `httpP95 = 7,159ms`.

### Blocking Findings Preventing Public Hybrid Promotion
1. **`CONCIERGE_RATE_GATE` RPC timeouts:** Even after raising the RPC timeout from `500ms` to `1,500ms` and short-circuiting redundant synthesis RPCs (`c0126b1`), `motkarta-concierge-ai-gate` still timed out at `1,500ms` on **3/6** post-rollout AI queries (`popular-french-gamla-stan`, `popular-sourdough-zinkensdamm`, `geo-slussen-500m`), indicating cold/cross-region latency on the single global Durable Object (`global-v1`).
2. **Gemma 4 tail latency (`RAG-15`, `RAG-16`):** Compacting the synthesis prompt (`30 -> 10` prioritized facts/card, `max_tokens: 250`) and parallelizing catalog loads (`1,091–2,421ms -> 142–697ms`) cut `workerP50` from `2,742ms` to **`1,948ms`**, brought `control-tokyo-sushi` down to `1,413ms` and `geo-nordligaste` down to `4,167ms` (under `4.5s`), and eliminated partial fallback on `geo-near-drop-coffee` (`5/5` cards grounded). However, Gemma 4 (`26B` MoE) still exhibits high tail latency (`7,973ms` on `geo-near-drop-coffee`, `workerP95 = 9,617ms`).
3. **Independent human holdout review pending (`RAG-12`, `RAG-20`):** Blinded review worksheet is ready in [`docs/ml/rag-holdout-human-review-packet.md`](rag-holdout-human-review-packet.md) and must be graded by genuine independent human reviewers before `RAG-24` sign-off.

---

## 4. Before / After Preview Optimization Capture (`dc4ef67` vs `c0126b1` vs `2d7f3b9`, 2026-12-07)

| Metric (8 AI-eligible diagnostic queries) | Baseline (`dc4ef67`, Gemma 4) | Compacted (`c0126b1`, Gemma 4) | Fast Model (`2d7f3b9`, Llama 3.1 8B Fast) |
| --- | ---: | ---: | ---: |
| `geo-nordligaste` (5 cards, hybrid + constrained) | `6,876ms` | `4,167ms` | **`2,795ms` (-59%)** |
| `geo-slussen-500m` (5 cards, constrained) | `3,167ms` (fallback) | `1,642ms` (fallback) | **`3,950ms` (constrained, < 4.5s)** |
| 1-card constrained synthesis stage | `1,005ms` | `843ms` | **`716–760ms`** |
| 5-card constrained synthesis stage | `2,936–4,459ms` | `3,473–7,973ms` | **`1,931–2,779ms`** |
| `constrained` synthesis completions | `3/8` | `3/8` | **`4/8`** |
| `workerP95Ms` | `6,876ms` | `9,617ms` | **`5,547ms` (warm queries `2.8–3.95s`)** |
| `ai_rate_gate_unavailable` | `5/8` (`500ms`) | `4/8` (`1,500ms`) | `3/8` (`2,500ms` — awaits `weur` DO deploy) |

### Remaining 2 Infrastructure Actions Before Blinded Holdout Capture
1. **Redeploy `motkarta-concierge-ai-gate` with `locationHint: 'weur'`** (`npx wrangler login && npx wrangler deploy -c wrangler.concierge-rate-gate.toml`) so the `ConciergeDailyBudget` Durable Object (`global-weur-v2`) runs in Western Europe next to Stockholm instead of timing out at `>2,500ms`.
2. **Complete independent human holdout review (`RAG-12`, `RAG-20`)** using [`docs/ml/rag-holdout-human-review-packet.md`](rag-holdout-human-review-packet.md) once `ai_rate_gate_unavailable == 0`.
