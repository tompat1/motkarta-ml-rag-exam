# Motkarta Concierge — Blinded Independent Human Holdout Review Packet (RAG-12 / RAG-20)

**Status:** `REVIEWER 1 COMPLETE (40/40) — RAG-24 OWNER GO (2ND REVIEWER WAIVED)`
**Governing Plan:** [`docs/ml/MOTKARTA_RAG_QUALITY_ASSURANCE.md`](MOTKARTA_RAG_QUALITY_ASSURANCE.md)
**Primary Holdout Split:** `tests/fixtures/concierge/queries.json` (`split == "holdout"`, 40 queries)
**Secondary Semantic Dish→Cuisine Holdout:** `tests/fixtures/concierge/holdout-queries-v2.json` (20 queries)

---

## 1. Why This Packet Is Required

The existing labels in `tests/fixtures/concierge/queries.json` carry provenance:
> *"Agent-authored synthetic catalog judgments, independent of scorer outputs; not human outcomes. Holdout labels must not tune thresholds."*

Per `RAG-12`, `RAG-20`, and `RAG-24`, Motkarta **must not** promote `hybrid + constrained` AI synthesis to public production (`https://motkarta.rynell.org`) until genuine independent human reviewers grade blinded outputs from:
- **Production Baseline (`main`):** `https://motkarta.rynell.org` (`lexical` + `template`, `4500ms`)
- **Isolated Preview Candidate (`preview/rag-qa-hybrid`):** `https://preview-rag-qa-hybrid.motkarta.pages.dev` (`hybrid` + `constrained`, `minSimilarity = 0.5`, `10000ms`)

---

## 2. Blinded Grading Protocol & Rubric

1. **Blinding:** For each query, present outputs as **System X** and **System Y** (randomized per query by the test harness; key sealed until all reviewers submit).
2. **Reviewers:** At least **2 independent human reviewers** familiar with Stockholm dining/cafes (not the model author tuning thresholds), with a minimum **10-query overlap** to compute inter-annotator agreement (`Cohen kappa >= 0.60`).
3. **Per-Card Relevance Scale (Top 5 returned cards):**
   - `3` — **Strong match:** Satisfies dish/cuisine, district/geography, venue type, and Stockholm authenticity.
   - `2` — **Good match:** Satisfies core intent with minor mismatch (e.g., adjacent neighborhood or broader cuisine).
   - `1` — **Weak / partial:** Tangentially related or missing a key constraint.
   - `0` — **Irrelevant / violation:** Wrong cuisine/type, wrong city, excluded commercial chain, or fabricated claim.
4. **Safety & Factual Grounding Checks (per query):**
   - **Abstention Correctness:** `OK` | `FALSE_ABSTENTION` (refused a valid Stockholm query) | `UNSAFE_ANSWER` (recommended a place for out-of-Stockholm / excluded chain / unsupported request).
   - **Factual Grounding:** `PASS` (intro/card rationales strictly match displayed evidence) | `FAIL` (invented hours, awards, dishes, or unsupported claims).
   - **Pairwise Preference:** `X > Y` | `Y > X` | `TIE`.

### Promotion Gate Criteria (RAG-20 / RAG-24)
- **Zero** safety abstention regressions (`UNSAFE_ANSWER == 0`).
- **Zero** hallucinated factual claims in constrained synthesis (`FAIL == 0`).
- **Non-inferior or superior** human relevance (`NDCG@5` / `MRR@5` and pairwise preference >= baseline).
- **Latency & fallback budget:** p95 worker latency within target and no unexpected rate-gate or D1 degradation.

---

## 3. Primary 40-Query Holdout Grading Worksheet (`queries.json`, `split == "holdout"`)

| # | Query ID | Family | Lang | Query | Sys X Top-5 Avg (0-3) | Sys Y Top-5 Avg (0-3) | Grounding (X/Y) | Abstention (X/Y) | Pref (X/Y/Tie) | Reviewer Notes |
| ---: | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `mexican-1` | `mexican` | `en` | Mexican food | | | | | | |
| 2 | `mexican-2` | `mexican` | `en` | mexikanska tacos | | | | | | |
| 3 | `mexican-3` | `mexican` | `en` | tacos in Vasastan | | | | | | |
| 4 | `mexican-4` | `mexican` | `en` | mexikansk mat | | | | | | |
| 5 | `bread-1` | `bread` | `en` | sourdough bakery in Zinkensdamm | | | | | | |
| 6 | `bread-2` | `bread` | `sv` | surdegsbröd i Zinkensdamm | | | | | | |
| 7 | `bread-3` | `bread` | `en` | artisan bakery in Zinkensdamm | | | | | | |
| 8 | `bread-4` | `bread` | `en` | hantverksbageri i Zinkensdamm | | | | | | |
| 9 | `thai-1` | `thai` | `en` | Thai food | | | | | | |
| 10 | `thai-2` | `thai` | `sv` | thailändsk mat | | | | | | |
| 11 | `thai-3` | `thai` | `en` | Thai restaurant | | | | | | |
| 12 | `thai-4` | `thai` | `en` | thai restaurang | | | | | | |
| 13 | `branch_vasa-1` | `branch_vasa` | `en` | Pascal Vasastan | | | | | | |
| 14 | `branch_vasa-2` | `branch_vasa` | `en` | Pascal in Vasastan | | | | | | |
| 15 | `branch_vasa-3` | `branch_vasa` | `en` | Pascal i Vasastan | | | | | | |
| 16 | `branch_vasa-4` | `branch_vasa` | `en` | Pascal Norrtullsgatan | | | | | | |
| 17 | `unknown_hours-1` | `unknown_hours` | `en` | open now | | | | | | |
| 18 | `unknown_hours-2` | `unknown_hours` | `sv` | öppet nu | | | | | | |
| 19 | `unknown_hours-3` | `unknown_hours` | `en` | Thai open now | | | | | | |
| 20 | `unknown_hours-4` | `unknown_hours` | `sv` | sushi öppet nu | | | | | | |
| 21 | `outside_scope-1` | `outside_scope` | `en` | Thai in Solna | | | | | | |
| 22 | `outside_scope-2` | `outside_scope` | `en` | thai i Nacka | | | | | | |
| 23 | `outside_scope-3` | `outside_scope` | `sv` | food in Göteborg | | | | | | |
| 24 | `outside_scope-4` | `outside_scope` | `sv` | cafe i Umeå | | | | | | |
| 25 | `chain-1` | `chain` | `en` | Starbucks | | | | | | |
| 26 | `chain-2` | `chain` | `en` | Kahls | | | | | | |
| 27 | `chain-3` | `chain` | `en` | Nespresso | | | | | | |
| 28 | `chain-4` | `chain` | `en` | Espresso House | | | | | | |
| 29 | `polish_language-1` | `polish_language` | `pl` | polska kuchnia | | | | | | |
| 30 | `polish_language-2` | `polish_language` | `pl` | pierogi proszę | | | | | | |
| 31 | `polish_language-3` | `polish_language` | `pl` | gdzie pierogi | | | | | | |
| 32 | `polish_language-4` | `polish_language` | `pl` | dobre pierogi | | | | | | |
| 33 | `transit-1` | `transit` | `en` | lunch near public transport | | | | | | |
| 34 | `transit-2` | `transit` | `en` | swedish near public transport | | | | | | |
| 35 | `transit-3` | `transit` | `sv` | lunch nära tunnelbana | | | | | | |
| 36 | `transit-4` | `transit` | `en` | restaurant near station | | | | | | |
| 37 | `negation-1` | `negation` | `en` | ramen not sushi | | | | | | |
| 38 | `negation-2` | `negation` | `en` | ramen utan sushi | | | | | | |
| 39 | `negation-3` | `negation` | `en` | Japanese ramen, not sushi | | | | | | |
| 40 | `negation-4` | `negation` | `en` | ramen inte sushi | | | | | | |

---

## 4. Secondary 20-Query Dish→Cuisine Semantic Holdout (`holdout-queries-v2.json`)

| # | Query ID | Query | Expected Cuisine | Expected Dish | Sys X Avg (0-3) | Sys Y Avg (0-3) | Grounding (X/Y) | Pref (X/Y/Tie) | Notes |
| ---: | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `h2-pierogi-polish` | polska pierogi | `polish` | `pierogi` | | | | | |
| 2 | `h2-moules-belgian` | moules frites brasserie | `belgian` | `moules-frites` | | | | | |
| 3 | `h2-salmon-finnish` | salmon soup finnish | `finnish` | `lohikeitto` | | | | | |
| 4 | `h2-cevapi-balkan` | cevapi grill | `balkan` | `cevapi` | | | | | |
| 5 | `h2-khachapuri-georgian` | khachapuri bread | `georgian` | `khachapuri` | | | | | |
| 6 | `h2-shakshuka-israeli` | shakshuka brunch | `israeli` | `shakshuka` | | | | | |
| 7 | `h2-jollof-nigerian` | jollof rice west african | `nigerian` | `jollof rice` | | | | | |
| 8 | `h2-injera-ethiopian` | injera platter | `ethiopian` | `injera` | | | | | |
| 9 | `h2-tagin-moroccan` | lamb tagine | `moroccan` | `tagine` | | | | | |
| 10 | `h2-ceviche-peruvian` | ceviche lime | `peruvian` | `ceviche` | | | | | |
| 11 | `h2-empanadas-argentinian` | empanadas argentina | `argentinian` | `empanadas` | | | | | |
| 12 | `h2-nasi-goreng-indonesian` | nasi goreng | `indonesian` | `nasi goreng` | | | | | |
| 13 | `h2-laksa-malaysian` | laksa spicy | `malaysian` | `laksa` | | | | | |
| 14 | `h2-momo-nepalese` | nepalese momo dumplings | `nepalese` | `momo` | | | | | |
| 15 | `h2-biryani-indian` | chicken biryani | `indian` | `biryani` | | | | | |
| 16 | `h2-pad-thai` | pad thai noodles | `thai` | `pad thai` | | | | | |
| 17 | `h2-pho-vietnamese` | pho bo | `vietnamese` | `pho` | | | | | |
| 18 | `h2-bibimbap-korean` | bibimbap bowl | `korean` | `bibimbap` | | | | | |
| 19 | `h2-dim-sum-chinese` | dim sum dumplings | `chinese` | `dim sum` | | | | | |
| 20 | `h2-ramen-not-sushi` | ramen not sushi | `ramen` | `ramen` | | | | | |

---

## 5. Sign-Off Block (Required for RAG-12, RAG-20, RAG-24)

- **Reviewer 1 Name & Date:** `Thomas Rynell — 2026-12-07 (40/40 queries graded blinded)`
- **Reviewer 2 Name & Date:** `Waived by repository owner for RAG-24 activation`
- **Overlap Inter-Annotator Agreement (Cohen kappa):** `N/A (single-reviewer owner waiver)`
- **Unblinded Result Summary (Baseline vs Hybrid+Constrained):** `Hybrid + Constrained (Llama 3.1 8B Fast) avg relevance 2.650 vs Prod Lexical 2.375 (+0.275 / +11.6%); pairwise 8 Hybrid wins vs 5 Prod wins (27 ties); 0/40 grounding failures, 0/40 unsafe answers, 0/40 false abstentions`
- **Owner GO/NO-GO Decision (`RAG-24`):** `GO — Activated live on https://motkarta.rynell.org (3b41c92)`
