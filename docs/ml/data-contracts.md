# ML data contracts

Concierge synthesis v2 uses Gemma 4's single completed chat response, rejects
truncation/refusals/tool calls, then validates existing fact IDs and server-selected
place order. Raw model text is not displayed. See the
[real-model trial](concierge-real-model-trial.md) for measured failures and lineage.

## Principles

Data contracts protect provenance and prevent signals from leaking across policy
boundaries. A field being technically available does not mean it is allowed in a
model or score.

Every derived dataset should be reconstructable from identified raw sources and
should preserve venue identity, capture time and transformation version.

## Geographic Cohort

Motkarta's production, review, ML training and RAG concierge cohorts are scoped
to Stockholm municipality unless a separate experiment explicitly documents a
different cohort. This matches the OSM baseline query for `Stockholms kommun`.

Curated and scraped inputs, including Tasstipset and manually curated
open-source records, must pass the shared Stockholm boundary guard before they
can be synced into `public/data/places.json` or admitted to the candidate queue.
Country-wide source crawls are allowed only as intermediate acquisition steps;
non-Stockholm records must be discarded before merge, scoring, candidate review
or RAG indexing.

Do not treat a default display area such as `Stockholm` as boundary evidence
when a source URL, address, locality or coordinates identify a place outside the
municipality.

## Tasstipset boundary

Tasstipset is an attribute source, not a venue discovery or quality-evidence
source. It may only add dog-friendly tags and attributed `dogFriendly` facts to
existing independently sourced restaurants, bakeries, cafés, coffee shops and
specialty coffee venues. It cannot create catalog/candidate records, promote
lifecycle, supply specialist-guide evidence or overwrite other venue fields.
Lodging, shops, parks, bars/pubs and unknown source categories are excluded.
See the [operational repair and rollback](operations-runbook.md#catalog-exclusions-and-tasstipset-feature-only-policy-2026-09-13).

## Venue identity

Preferred stable identity order:

1. OSM type plus OSM ID when available.
2. Internal `establishments.id` after entity resolution.
3. Explicit reviewed duplicate mapping.

Names alone are not stable identifiers. Renaming, transliteration and multiple
locations make name-only joins unsafe.

The [concierge audit](concierge-catalog-readiness.md) confirms that public CRC32
OSM IDs and D1 establishment IDs have zero numeric overlap. These are separate
namespaces. Derived OSM mappings need name/location checks and collision review;
a matching name or 32-bit hash alone does not authorize merging records.
Concierge index input must use the D1 runtime normalization.

The [implemented bridge](concierge-reconciliation.md) carries `idNamespace`, full
`osmIdentity` and corroborated `osmAliases` without changing numeric IDs. These
fields identify map records; they are not scoring evidence. `sourceArea` retains
source locality separately from derived display regions. Existing closure labels
remain authoritative; neither bridge metadata nor duplicate aliases can promote
venue lifecycle or hidden-gem status.

## Data classes

### Publication controls v1

`GET /api/place-visibility` returns `{ blocked: PlaceIdentity[] }` from D1 rows
marked `closed_wrong_category`, with `Cache-Control: no-store`. The public
response contains only venue ID, namespace, name, full OSM identity when known,
and coordinates; private review notes and reviewer data are not exposed.
Missing D1 or failed status reads return 503, never an empty successful exclusion
list. Vite's local development endpoint explicitly has no D1 overrides; source
closure labels still apply.

Matching uses a shared namespace plus ID, full OSM identities/recorded aliases,
or (only when an OSM identity is missing) an exact normalized name with latitude
and longitude each within 0.0001 degrees. Names alone and numeric IDs across
namespaces cannot suppress a venue. Conflicting full OSM identities do not match
through proximity. Ambiguous legacy records without a usable identity/location
need manual identity repair before cross-catalog removal can be guaranteed.

Static `lifecycleState: closed` and `validationLabel: closed_wrong_category`
exclude records before map/list/saved rendering. Duplicate-merged records are
excluded individually without suppressing their surviving canonical venue.
Admin removal/restore remain `promote` review events with existing lifecycle and
validation-label meanings. This does not introduce preference labels, train a
model, or change the scorer or event version.

| Class | Examples | Allowed use |
| --- | --- | --- |
| Neutral facts | name, address, coordinates, hours, website | Display, matching, context |
| Open structural attributes | cuisine, venue type, OSM tags | Filtering, scoring, modelling with caveats |
| Independent evidence | guide, editorial, inspection, community verification | Quality/confidence and gates |
| Motkarta engagement | impressions, saves, visits, would-return | Exposure-adjusted evaluation and future ranking |
| Commercial platform audit | platform rating, review count, prominence | Quarantined residual research only |
| Computed scores | quality, relevance, discovery, recommendation | Ranking/explanation according to owning subsystem |
| Model outputs | residual, interval, confidence | Candidate research according to model card |
| Lifecycle/admin labels | candidate, verified, featured, validation label | Human governance and supervised labels |

## Residual-model training input

Required CSV columns:

| Column | Type | Rules |
| --- | --- | --- |
| `platform_rating` | float | Required, numeric, 1 through 5; quarantined target |
| `review_count` | integer/float | Required, non-negative after cleaning; transformed with `log1p` |
| `price_level` | numeric | Required column; missing values may be imputed |
| `latitude` | float | Required column; missing values may be imputed but reduce spatial meaning |
| `longitude` | float | Required column; missing values may be imputed but reduce spatial meaning |
| `category` | string | Required; categorical |
| `cuisine` | string | Required; categorical; normalization should precede training |
| `district` | string | Required; categorical |
| `chain_status` | string | Required; expected independent/chain/unknown |

Recommended lineage columns, retained unchanged when present:

- `name`
- internal or OSM identity
- source/capture timestamps
- `independent_evidence_count`
- `current_existence_verified`
- `latest_verified_date`
- `distinctiveness_verified`

Do not add a feature merely because it improves aggregate error. First document
its provenance, bias mechanism and whether it violates quarantine.

## Residual-model output

| Field | Meaning |
| --- | --- |
| `expected_platform_rating_oof` | Prediction from a model that did not train on this venue/fold |
| `expected_platform_rating` | Compatibility alias for the OOF prediction |
| `rating_residual` | Actual platform rating minus OOF expected rating |
| `residual_interval_radius` | Cross-fitted empirical error radius |
| `residual_lower_bound` | Residual minus error radius |
| `residual_upper_bound` | Residual plus error radius |
| `underexposure_confidence` | Monotonic research confidence; not calibrated probability |
| `discovery_percentile` | Percentile rank of residual within this run |
| `ml_fold_id` | Validation fold that produced the prediction |
| `ml_validation_strategy` | Spatial grouping or documented fallback |
| `ml_model_version` | Immutable model behavior identifier |
| `ml_lifecycle_state` | Always `candidate` for model proposals |
| `ml_allowed_use` | Human-readable restriction |
| `source_gap_flags` | Evidence missing before possible promotion |
| `ml_candidate_reason` | Auditable explanation of residual and gaps |

The percentile is run-relative. It is not comparable across independently
filtered datasets unless their cohort definition is identical.

## Model diagnostics

`fit_discovery_model()` attaches `DiscoveryDiagnostics` to the returned
DataFrame's `attrs` during in-process use:

- Model version
- Number of folds
- Validation strategy
- Mean absolute error
- Root mean squared error
- Nominal interval coverage
- Observed interval coverage

CSV does not preserve DataFrame attributes. Operational jobs that need durable
diagnostics must write them to a separate JSON manifest in a future change. Do
not assume the CSV contains run-level diagnostics.

## Structural anomaly output

Canonical fields:

| Field | Meaning |
| --- | --- |
| `spatial_density_300m` | Nearby venue count within approximately 300 metres |
| `tag_complexity` | Count of non-trivial structured tags |
| `opening_hours_score` | Metadata completeness proxy, not service quality |
| `historic_longevity` | OSM-derived stability proxy, not business age proof |
| `structural_interest_index` | Deterministic combination used for review prioritization |
| `structural_anomaly_score` | Isolation Forest class, normally 1 or -1 |
| `is_structural_anomaly` | Unusual record plus above-median structural interest |

Legacy aliases:

- `gem_index` maps to `structural_interest_index`.
- `anomaly_score` maps to `structural_anomaly_score`.
- `is_hidden_gem` is always false when set by this module.

## Recommendation event contract

Table: `recommendation_events`.

| Column | Required | Description |
| --- | --- | --- |
| `id` | Generated | Event primary key |
| `establishment_id` | Yes | Foreign key to venue |
| `anonymous_user_id` | No | Rotating application identifier, never raw IP/fingerprint |
| `session_id` | Yes | Groups one recommendation/search journey |
| `event_type` | Yes | One of the controlled event types below |
| `result_position` | For impressions | Zero-based position in the rendered result set |
| `recommendation_mode` | Yes | One of the controlled recommendation modes below |
| `query_context_json` | No | Minimized structured context; unrestricted user text is rejected |
| `model_version` | Yes | Scorer/ranker version that generated exposure |
| `occurred_at` | Yes | UTC ISO-8601 timestamp |
| `idempotency_key` | Yes for new events | Stable key used to deduplicate repeated renders/actions |
| `received_at` | Yes for new events | UTC ingestion timestamp |
| `expires_at` | Yes for new events | UTC timestamp for retention cleanup eligibility |
| `schema_version` | Yes for new events | Event contract version, currently `recommendation-events-v1` |
| `privacy_version` | Yes for new events | Privacy/identifier contract version, currently `privacy-rotation-v1` |

Allowed event types:

- `impression`
- `profile_view`
- `save`
- `direction_request`
- `confirmed_visit`
- `would_return`
- `dismiss`

Allowed recommendation modes:

- `search`
- `map`
- `list`
- `concierge`
- `nearby`
- `saved`
- `curated`
- `hidden_gems`

Allowed query-context keys:

| Key | Allowed values |
| --- | --- |
| `hasQuery` | Boolean only |
| `queryLengthBucket` | `none`, `short`, `medium`, `long` |
| `kind` | `all_places`, `curated`, `saved`, `latest`, `restaurant`, `bakery`, `cafe`, `specialty_coffee` |
| `cuisine` | Controlled cuisine tokens, or `other` for uncategorized/new cuisine values |
| `mode` | `all_recommendations`, `hidden_gems`, `popular_now`, `local_favourites`, `quality_first`, `recently_opened`, `expert_selected`, `most_verified`; legacy `for_you` remains accepted for old shadow events |
| `sortMode` | `motkarta_score`, `distance`, `alphabetical`, `surprise_me`; legacy `best_match` remains accepted for old shadow events |
| `resultCount` | Integer from 0 through 5000 |
| `surface` | `results`, `map`, `place_detail`, `concierge` |

Display labels such as `Restaurant`, `All recommendations` or arbitrary strings under an
allowed key are rejected. Frontend instrumentation converts UI labels into these
tokens before submitting events.

### Impression rules

- Record every venue actually rendered in a result set.
- Record zero-based position and model version.
- Do not record candidates fetched but never displayed.
- Deduplicate repeated renders caused only by UI reconciliation. Distinct result
  set exposures use an idempotency key built from session, event, venue, position,
  model version, a per-result-set identity and a hash of the complete structured
  query context.
- Current foundation uses rendered result rows as impressions; scrolling into view
  is not required in version `recommendation-events-v1`.
- Associate later outcomes with the most relevant prior impression/session.

### Outcome hierarchy

Signals are not equally strong. Initial interpretation:

```text
would_return > confirmed_visit > direction_request > save > profile_view
dismiss = explicit negative feedback
no action after impression = weak/ambiguous, not a hard negative
```

This hierarchy is policy guidance, not a fixed numeric target. Any target
construction must be documented and versioned.

## Human labels

Admin validation labels include:

- `known_mainstream`
- `known_hidden_gem`
- `not_enough_evidence`
- `closed_wrong_category`

Duplicate-resolution actions are exported separately and must never contaminate
hidden-gem/mainstream training labels.

Human labels require reviewer time and context. Preserve timestamp, notes,
lifecycle transition and label export version.

## Privacy and retention

- Use rotating pseudonymous identifiers.
- Never store raw IP addresses, advertising IDs or precise device fingerprints.
- Minimize query context; avoid storing free text unless necessary and reviewed.
- Do not infer or store sensitive traits from behavior.
- Define retention before enabling collection.
- Provide a deletion/rotation strategy before using persistent user identifiers.
- Aggregate or remove event-level data when its learning purpose expires.

Privacy requirements are product requirements, not optional model cleanup.

Current foundation:

- Browser-generated `anonymous_user_id` values rotate after 30 days.
- `session_id` is session-scoped browser storage.
- Default event retention is 180 days, bounded by endpoint configuration to
  7-365 days.
- New rows include `expires_at`; expired rows are reported by the shadow-quality
  endpoint before any cleanup automation is introduced.
- Raw query text is not accepted in `query_context_json`.
- Browser ingestion rejects cross-origin writes by default, supports an optional
  ingestion token and applies per-client write quotas before D1 persistence.
- The shadow-quality report requires `received_at`, `schema_version`,
  `privacy_version` and `expires_at` metadata before `qualityReady` can become
  true.

## Versioning

Version separately:

- Raw dataset snapshot/capture date
- Normalization/entity-matching version
- Feature-contract version
- Model version
- Ranking-policy version
- Event schema version
- Label export version

A model version must change when preprocessing, features, target, folds,
hyperparameters or post-processing can alter predictions. Documentation-only
changes do not require a model version bump.

## Concierge facts and response contract (2026-09-05)

`lib/concierge/contracts.ts` defines the versioned request context, source facts,
canonical venue additions, structured cards and response. See
[Concierge RAG](concierge-rag.md#data-and-grounding) for field lineage and unknown
handling. `sourcePriceLevel` preserves null independently of scorer defaults;
evidence records retain URLs and capture dates without becoming field verification.
Raw client venue corpora are rejected. No database/event migration is introduced.
RAG scope uses the shared locality policy and conservatively declines coordinate-
only records; the importer’s broader fallback is not sufficient RAG scope evidence.

The response carries an additive `abstentionReason` when `status` is
`clarification` or `unavailable`. Controlled reasons distinguish an ambiguous
query, no verified catalog match, insufficient field evidence, missing location,
unsupported live-hours checks, requests outside Stockholm, excluded chains, the
end of paginated results and catalog unavailability. Clients must use the reason
to present a specific recovery step. They must not convert retrieval similarity
or an LLM self-assessment into a user-facing confidence percentage. The response
schema remains `concierge-response-v1`; the optional reason is backward-compatible
and does not change retrieval, ranking or synthesis semantics.

## Catalog Source-Fact Enrichment Contract (2026-09-07)

`execution/enrich_catalog.py` and `execution/apply_enrichment.py` govern catalog fact enrichment:

1. **Provenanced Fact Standard**: Every `SourceFact` must explicitly specify `placeId`, `field` (`dish`, `atmosphere`, `openingHours`, `priceSEK`, `dogFriendly`, `tags`), `value`, `source`, `verification` (`listed` vs `verified`), and `capturedAt`.
2. **Phase 1 (Deterministic Extraction)**: Re-extracts facts from OSM raw JSON (`data/raw/osm_stockholm_food_places.json`), editorial ground-truth files (`data/husa_guide_ground_truth.json`, `data/white_guide_ground_truth.json`, `data/visit_stockholm_ground_truth.json`, `data/tasstipset_stockholm_ground_truth.csv`), and open curated sources (`data/curated_open_places.json`).
3. **Phase 2 (Website Scraping)**: Scrapes venue homepages behind `--scrape` flag. Strict invariants:
   - Must obey `robots.txt` using `urllib.robotparser`.
   - Must use User-Agent `MotkartaBot/1.0 (+https://motkarta.se/bot)`.
   - Rate limit of 0.5s pause per request; responses cached in `.tmp/scraped_html_cache/`.
   - Facts extracted from venue websites are marked `verification: "listed"` (self-reported), never `verified`.
4. **Core Values Protection**: No commercial platform ratings or popularity metrics are ever admitted. Unverified commercial claims or paid promotion are strictly rejected.

## Neutral enrichment repair (2026-09-17)

Hours, website prices and OSM Wi-Fi facts follow the
[sourced enrichment contract](../enrichment-repair.md). Unknown values are not
category estimates. `place_source_facts` is neutral provenance and must not be
joined into quality evidence or hidden-gem eligibility counts. Display price
symbols do not populate static scoring `priceLevel`. Scorer and model versions
are unchanged. Rebuild any downstream fact index from the repaired catalog before
activation; old document hashes are not evidence that removed defaults are true.

## Thatsup Curated Source Policy (2026-11-23)

**Thatsup Stockholm** (`id: "thatsup"`, `https://thatsup.se/stockholm/`) is an admitted curated source used to **discover places and verify fit**, while requiring **separate independent evidence for quality**.

- **Why included**: Named editorial team, dated neighbourhood and cuisine guides, frequent coverage of new openings, and signed staff picks explaining why writers return to venues (e.g. [Thatsup staff favourites](https://thatsup.se/stockholm/article/thatsup-redaktionens-favoritkrogar-i-stockholm-som-alltid-levererar)).
- **Commercial independence caveat**: Thatsup sells Premium packages to local businesses and markets strategic placements in its guides (`https://thatsup.se/about/annonsera`). Because individual paid placements cannot be reliably verified across all guides, a guide mention alone is too ambiguous to count as an independent endorsement.

| Motkarta Signal | How Thatsup Is Used |
| :--- | :--- |
| **Relevans / Färskhet** | Use guides to spot candidates and gather leads on cuisine, atmosphere, and openings. Verify operational details directly with the venue. |
| **Kvalitet / Evidence confidence** | Give a signed, specific editorial account limited weight. Require corroboration from a separate independent source or a Motkarta field visit before assigning high confidence. Exclude known paid/Premium placements from quality scoring. |
| **Popularitet / Upptäckt** | Give guide order and repeat appearances **zero weight**. Count multiple Thatsup mentions as a single publisher, and let places with little media coverage qualify on their own evidence. |


## Stockholms Stad Polygon, Outer-Ring Gate & Scorer v1.2 Contract (2026-12-02)

- **Publication Boundary Gate (`motkarta/stockholm_boundary.py`, `lib/stockholm-boundary-gate.ts`, `lib/place-visibility.ts`, `scripts/validate-artifact.sh`)**:
  - Replaces bounding-box + `"stockholm"` text short-circuiting with a 22-vertex **Stockholms stad polygon** (`point_in_stockholm_polygon` / `pointInStockholmPolygon`), an expanded exurban exclusion list (`älta`, `åkersberga`, `österskär`, `saltsjöbaden`, `gustavsberg`, `boo`, `orminge`, `handen`, `jordbro`, `tumba`, `västerhaninge`), and a hard **17.5 km** distance cap from Sergels Torg.
  - Outside the Stockholms stad polygon: only venues `<= 17.5 km` with explicit curated corroboration are published (preserving curated metro gems like *450 Gradi*, *Funky Chicken Food Truck*, *Ulriksdals Wärdshus*, and *The Bishops Arms Sundbyberg* while blocking uncurated exurban outliers).
  - Outer Stockholms stad (`> 9.0 km`): requires curated corroboration or a structured OSM profile (`sourceFacts` + non-empty `cuisine`).
- **Scoring & Evidence Normalization (`transparent-scorer-v1.2`, `lib/scoring.ts`)**:
  - Normalizes all `evidence.*` fields (`0–1` and `0–100`) uniformly via `signalStrength()`, rewards distinct independent curated sources (`countCuratedSources()`) and explicit admin/user curation (`isAdminOrUserCurated()`), and applies a `-18` relevance adjustment to uncurated outer-suburb baseline OSM nodes when no specific suburb is requested.
- **Geographic Concierge Contract (`lib/concierge/contracts.ts`, `lib/concierge/geography.ts`)**:
  - `RankedCandidate` carries an optional `geoSummary?: string` (rendered into `ConciergeCard.whyItMatches` alongside `distanceKm`) without breaking `concierge-response-v1`.
- **Curated Corpus Scale**: **3,301** published Stockholm venues across **18** verified curated sources (including Thatsup Stockholm, Stockholm City Break, and Visit Stockholm Open API CC BY 4.0) with Burgerdudes cuisine hygiene (`scripts/enrich_curated_sources.py`).
