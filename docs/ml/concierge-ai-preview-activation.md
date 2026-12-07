# Concierge AI preview activation & production promotion

This runbook documents the activation and promotion path for **hybrid retrieval + constrained synthesis**.
Workers AI bindings (`[ai]`), Vectorize index (`CONCIERGE_INDEX`), `CONCIERGE_RATE_GATE` (`weur` Durable Object), and `cpu_ms = 10000` are provisioned and **live in production** (`wrangler.toml`, `3b41c92`, `RAG-24` owner GO on 2026-12-07) with `CONCIERGE_RETRIEVAL_MODE = "hybrid"`, `CONCIERGE_SYNTHESIS_MODE = "constrained"`, `CONCIERGE_SYNTHESIS_MODEL = "@cf/meta/llama-3.1-8b-instruct-fast"`, `CONCIERGE_MIN_SIMILARITY = "0.5"`, and `CONCIERGE_DEADLINE_MS = "10000"`. See [RAG Release Evidence](rag-release-evidence.md).

## Prerequisites

1. **Rate gate deployed** — one-time Worker setup:
   ```bash
   npm run deploy:concierge-rate-gate
   ```
2. **Vector index verified** — `motkarta-concierge-preview-v1` (1,024-d cosine,
   `@cf/baai/bge-m3`). Re-sync if D1 drifted. The 2026-09-20 apply verified **3,140**
   current documents (430 upserts, 3 O'Learys deletions from the 3,143 trial index):
   ```bash
   python3 execution/index_concierge.py \
     --input .tmp/concierge-readiness/canonical-d1.json \
     --index motkarta-concierge-preview-v1 \
     --previous .tmp/concierge/previous-manifest.json \
     --output .tmp/concierge/index-plan.json
   # Review plan, then apply with credentials and --max-input-tokens budget.
   ```
3. **Full test gate clean** on the branch you deploy:
   ```bash
   npm run test:gate
   ```

## Deploy synthesis-only preview (lexical + Gemma)

Safe intermediate step — AI fact selection without vector search.

```bash
npm run build
npm run preview:concierge-ai:prepare
npx wrangler pages deploy dist --cwd .tmp/concierge-ai-preview \
  --project-name motkarta --branch concierge-ai-preview --commit-dirty true
npm run preview:concierge-ai:smoke -- https://concierge-ai-preview.motkarta.pages.dev
npm run preview:concierge-ai:smoke -- --apply https://concierge-ai-preview.motkarta.pages.dev
```

Expected response header: `x-motkarta-preview: ai-synthesis-readonly-v1`  
UI badge: **Lexical search · AI fact selection**

## Deploy full RAG preview (hybrid + Gemma)

```bash
npm run build
npm run preview:concierge-ai:prepare:hybrid
npx wrangler pages deploy dist --cwd .tmp/concierge-ai-preview \
  --project-name motkarta --branch concierge-ai-hybrid-preview --commit-dirty true
npm run preview:concierge-ai:smoke:hybrid -- https://concierge-ai-hybrid-preview.motkarta.pages.dev
npm run preview:concierge-ai:smoke:hybrid -- --apply https://concierge-ai-hybrid-preview.motkarta.pages.dev
```

Expected response header: `x-motkarta-preview: ai-hybrid-readonly-v1`  
UI badge: **Hybrid search · AI fact selection**

Preview wrangler vars (generated under `.tmp/concierge-ai-preview/wrangler.toml`):

| Var | Hybrid preview value |
| --- | --- |
| `CONCIERGE_RETRIEVAL_MODE` | `hybrid` |
| `CONCIERGE_SYNTHESIS_MODE` | `constrained` |
| `CONCIERGE_SYNTHESIS_MODEL` | `@cf/meta/llama-3.1-8b-instruct-fast` (3.3× faster than Gemma 4 with identical schema fidelity) |
| `CONCIERGE_MIN_SIMILARITY` | `0.5` |
| `CONCIERGE_DEADLINE_MS` | `10000` (production & preview) |
| `limits.cpu_ms` | `10000` |

## Demo queries (side-by-side vs production)

| Query | Why it shows RAG |
| --- | --- |
| `god pasta nära Södermalm` | Mixed SV/EN, semantic cuisine intent |
| `cozy place to unwind` | Atmosphere without exact lexical tokens |
| `Tbilisi in Södermalm` | Name + district fusion (review carefully) |
| `Drop Coffee Roasters` | Exact-name path still works |
| `bästa pizzeriorna i stan` | Baseline cuisine query |

Check `diagnostics.fallbackReasons` in the JSON response. Empty array = full RAG path.
`no_current_semantic_matches` = lexical fallback within hybrid mode (valid).

## Safety boundaries (unchanged)

- Preview hostnames only (`.motkarta.pages.dev`); production hostnames refused.
- Read-only D1 facade (three catalog SELECTs).
- No admin, reviews, or recommendation-event APIs.
- Rate gate: 5 requests/min/client, 200 AI units/day.
- Rollback: redeploy lexical preview or delete the preview branch deployment.

## Production promotion status & gate checklist

- [x] Blinded 40/40 holdout evaluated by Reviewer 1 (`Thomas Rynell`, 2026-12-07): Hybrid + Constrained `2.650` vs Prod Lexical `2.375` (`+11.6%`), `8` vs `5` wins, `0` grounding/unsafe/false-abstention failures (2nd reviewer overlap waived by owner).
- [x] Catalog enrichment verified (`3,292` Vectorize vectors synced, D1/Vectorize `vectorId`+hash hydration live, `318` SL rail stations & `3,145` venue `transit` facts integrated).
- [x] Atmosphere relevance gating and pagination exclusions enforced in semantic candidate hydration.
- [x] Fail-closed rate gate integration (`weur` Durable Object) and zero-charge bypass for actions/unretrievables verified.
- [x] Workers AI bindings and Vectorize index provisioned in `wrangler.toml` (`cpu_ms = 10000`).
- [x] Production runtime switch to hybrid retrieval and constrained synthesis (`RAG-24` live at `3b41c92` on `https://motkarta.rynell.org`).

See [Concierge RAG](concierge-rag.md) for runtime authority and rollback order
(synthesis → template first, hybrid → lexical second).
