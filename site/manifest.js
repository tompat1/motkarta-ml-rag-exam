export const REPO_OWNER = "tompat1";
export const REPO_NAME = "motkarta-ml-rag-exam";
export const REPO_BRANCH = "main";
export const GITHUB_URL = `https://github.com/${REPO_OWNER}/${REPO_NAME}`;
export const GITHUB_ZIP_URL = `${GITHUB_URL}/archive/refs/heads/${REPO_BRANCH}.zip`;
export const LIVE_SITE_URL = "https://motkarta.rynell.org";

export function colabUrl(path) {
  return `https://colab.research.google.com/github/${REPO_OWNER}/${REPO_NAME}/blob/${REPO_BRANCH}/${path}`;
}

export function githubBlobUrl(path) {
  return `${GITHUB_URL}/blob/${REPO_BRANCH}/${path}`;
}

export const DATA_FILES_FOR_PYODIDE = [
  "data/stockholm_food_places_scored.csv",
  "data/places_slice.json",
  "data/stockholm_food_excluded_chains.csv",
  "data/stockholm_food_duplicates.csv",
  "data/ranking_ab_experiment.json",
  "data/rag_provider_capture.json",
  "data/coverage_stats.json",
  "data/catalog_freshness_report.json",
];

export const NOTEBOOKS = [
  {
    id: "01",
    path: "notebooks/01_eda_and_data_quality.ipynb",
    title: "01 — EDA & Data Quality Gates",
    stage: "Stage 1 · EDA & Anomalies",
    summary:
      "District & category distributions, field completeness audit, commercial chain exclusion log, Isolation Forest structural anomalies, and Swedish Metodreflektion.",
    pyodideReady: true,
  },
  {
    id: "02",
    path: "notebooks/02_baselines_scoring_and_ltr.ipynb",
    title: "02 — Baselines, Multi-Signal Scoring & LTR",
    stage: "Stage 2 · Cross-Validated ML",
    summary:
      "A/B ranking experiment (Raw Popularity vs. Multi-Signal), 5-fold CV HistGradientBoostingRegressor, OOF residuals, permutation importance, and Swedish Metodreflektion.",
    pyodideReady: true,
  },
  {
    id: "03",
    path: "notebooks/03_hybrid_vector_rag_and_evaluation.ipynb",
    title: "03 — Hybrid Vector RAG & Live Evaluation",
    stage: "Stage 3 · Vector Space & Live Metrics",
    summary:
      "TF-IDF + SVD semantic geometry, cosine nearest-neighbor retrieval on Stockholm venues, live Cloudflare Vectorize capture metrics, and Swedish Metodreflektion.",
    pyodideReady: true,
  },
  {
    id: "04",
    path: "notebooks/04_full_vector_rag_and_llm_synthesis.ipynb",
    title: "04 — Full Vector RAG & Gemma-4 Synthesis",
    stage: "Stage 4 · End-to-End RAG & Guardrails",
    summary:
      "Production TypeScript fact serialization, Lexical vs. Dense vs. Hybrid RRF (k=60), Gemma-4 anti-hallucination validator proof, Abstention Policy, and Swedish Metodreflektion.",
    pyodideReady: "partial",
  },
];

export const DOCS = [
  {
    slug: "del1",
    group: "Exam & Presentations",
    path: "docs/del1-teori-och-sjalvutvardering.md",
    title: "Del 1 — Teoretiska frågor & Självutvärdering",
    lang: "sv",
    badge: "VG · Exam",
    summary: "All 20 theoretical AI/ML questions with math derivations + 3 self-evaluation reflections.",
  },
  {
    slug: "readme",
    group: "Exam & Presentations",
    path: "README.md",
    title: "Repository Overview (README)",
    lang: "en",
    badge: "Overview",
    summary: "Complete architecture, reproducibility guide, visual evidence, and repository map.",
  },
  {
    slug: "presentation",
    group: "Exam & Presentations",
    path: "docs/presentation-motkarta.md",
    title: "MOTKARTA 7-Slide Presentation",
    lang: "sv",
    badge: "Slides",
    summary: "Slide-by-slide walkthrough: Rådata, 18 sources, Forest methodology, Hybrid RAG & RAG Triad.",
  },
  {
    slug: "initial-proposal",
    group: "Exam & Presentations",
    path: "docs/initial-proposal.md",
    title: "Initial Course Pitch (Autumn 2026)",
    lang: "en",
    badge: "Origin",
    summary: "Original one-page proposal ('An Concierge ;)') and pitch-to-production comparison.",
  },
  {
    slug: "ml-readme",
    group: "Architecture & ML Docs",
    path: "docs/ml/README.md",
    title: "ML Documentation Index",
    lang: "en",
    badge: "Index",
    summary: "Entry point for all Motkarta ML, data-contract, and RAG technical specifications.",
  },
  {
    slug: "architecture",
    group: "Architecture & ML Docs",
    path: "docs/ml/architecture.md",
    title: "System Architecture & Scorer v1.2",
    lang: "en",
    badge: "Core",
    summary: "End-to-end ML pipeline, transparent-scorer-v1.2, and multi-source weighting design.",
  },
  {
    slug: "concierge-rag",
    group: "Architecture & ML Docs",
    path: "docs/ml/concierge-rag.md",
    title: "Concierge Hybrid Vector RAG Spec",
    lang: "en",
    badge: "RAG",
    summary: "Intent parsing, coordinate geography/waterfront search, RRF fusion, and synthesis contracts.",
  },
  {
    slug: "concierge-real-model-trial",
    group: "Architecture & ML Docs",
    path: "docs/ml/concierge-real-model-trial.md",
    title: "Real-Model Trial (bge-m3 + Gemma-4)",
    lang: "en",
    badge: "Trial",
    summary: "3,143 verified vectors, 128 live queries, 32 Gemma-4 calls, and latency/guardrail findings.",
  },
  {
    slug: "concierge-evaluation",
    group: "Architecture & ML Docs",
    path: "docs/ml/concierge-evaluation.md",
    title: "Concierge Local Evaluation (128 Queries)",
    lang: "en",
    badge: "Eval",
    summary: "Historical lexical vs. corrected RAG comparison: Recall@50, NDCG@5, Abstention, Exact-Name.",
  },
  {
    slug: "data-contracts",
    group: "Architecture & ML Docs",
    path: "docs/ml/data-contracts.md",
    title: "Data Contracts & Boundary Gates",
    lang: "en",
    badge: "Data",
    summary: "Schemas, Stockholms stad polygon gate, chain exclusion rules, and provenance contracts.",
  },
  {
    slug: "training-and-evaluation",
    group: "Architecture & ML Docs",
    path: "docs/ml/training-and-evaluation.md",
    title: "Training & Evaluation Methodology",
    lang: "en",
    badge: "ML",
    summary: "Cross-validation, counterfactual LTR evaluation, drift checks, and anti-leakage policy.",
  },
  {
    slug: "rag-implementation-plan",
    group: "Architecture & ML Docs",
    path: "docs/ml/rag-implementation-plan.md",
    title: "RAG Implementation Plan",
    lang: "en",
    badge: "Plan",
    summary: "Phased rollout plan from lexical baseline to Vectorize embeddings and constrained synthesis.",
  },
  {
    slug: "concierge-holdout-v2",
    group: "Architecture & ML Docs",
    path: "docs/ml/concierge-holdout-v2.md",
    title: "Concierge Holdout v2 Specification",
    lang: "en",
    badge: "Holdout",
    summary: "Untouched holdout split rules and intent-family leakage prevention.",
  },
  {
    slug: "concierge-catalog-readiness",
    group: "Architecture & ML Docs",
    path: "docs/ml/concierge-catalog-readiness.md",
    title: "Catalog Readiness Audit",
    lang: "en",
    badge: "Audit",
    summary: "D1 canonical catalog audit and public map identity bridge verification.",
  },
  {
    slug: "concierge-reconciliation",
    group: "Architecture & ML Docs",
    path: "docs/ml/concierge-reconciliation.md",
    title: "Catalog Reconciliation Policy",
    lang: "en",
    badge: "Policy",
    summary: "Locality, chain, and status reconciliation between D1 and public snapshots.",
  },
  {
    slug: "concierge-preview",
    group: "Architecture & ML Docs",
    path: "docs/ml/concierge-preview.md",
    title: "Concierge Preview Environment",
    lang: "en",
    badge: "Preview",
    summary: "Preview deployment topology, rate gates, and fallback telemetry.",
  },
  {
    slug: "concierge-ai-preview-activation",
    group: "Architecture & ML Docs",
    path: "docs/ml/concierge-ai-preview-activation.md",
    title: "AI Preview Activation Checklist",
    lang: "en",
    badge: "Ops",
    summary: "Pre-flight verification gates for enabling live Workers AI + Vectorize bindings.",
  },
  {
    slug: "concierge-future-roadmap",
    group: "Architecture & ML Docs",
    path: "docs/ml/concierge-future-roadmap.md",
    title: "Concierge Future Roadmap",
    lang: "en",
    badge: "Roadmap",
    summary: "Next iterations for real-catalog human labels, calibration, and personalization.",
  },
  {
    slug: "operations-runbook",
    group: "Architecture & ML Docs",
    path: "docs/ml/operations-runbook.md",
    title: "Operations Runbook",
    lang: "en",
    badge: "Ops",
    summary: "Production indexing, drift monitoring, incident fallbacks, and rollback steps.",
  },
  {
    slug: "maintenance-and-change-policy",
    group: "Architecture & ML Docs",
    path: "docs/ml/maintenance-and-change-policy.md",
    title: "Maintenance & Change Policy",
    lang: "en",
    badge: "Governance",
    summary: "Governance rules for schema changes, exclusion updates, and model upgrades.",
  },
];

export const FIGURES = [
  {
    path: "figures/00_system_architecture.svg",
    title: "00 — End-to-End System Architecture",
    category: "Architecture",
    width: 1120,
    height: 490,
  },
  {
    path: "figures/01_eda_districts_and_completeness.svg",
    title: "01 — EDA Districts & Completeness Audit",
    category: "EDA",
    width: 1120,
    height: 480,
  },
  {
    path: "figures/02_feature_correlations_and_anomalies.svg",
    title: "02 — Feature Correlations & Isolation Forest Anomalies",
    category: "EDA & Outliers",
    width: 1120,
    height: 480,
  },
  {
    path: "figures/03_baseline_vs_multisignal_and_ltr.svg",
    title: "03 — Baseline vs. Multi-Signal & 5-Fold CV Residuals",
    category: "ML & LTR",
    width: 1120,
    height: 480,
  },
  {
    path: "figures/04_vector_space_pca_projection.svg",
    title: "04 — Semantic Document Vector Space (SVD Projection)",
    category: "Embeddings",
    width: 1120,
    height: 480,
  },
  {
    path: "figures/05a_rag_query_sequence.svg",
    title: "05a — Live Hybrid Vector RAG Request Sequence",
    category: "RAG Flow",
    width: 1120,
    height: 450,
  },
  {
    path: "figures/05_rag_live_evaluation_proof.svg",
    title: "05 — Live Hybrid Vector RAG Evaluation Proof",
    category: "Live RAG",
    width: 1120,
    height: 510,
  },
  {
    path: "figures/06_full_rag_trial_and_guardrails.svg",
    title: "06 — Full Vector RAG Trial & Gemma-4 Anti-Hallucination Guardrails",
    category: "Guardrails",
    width: 1120,
    height: 490,
  },
  {
    path: "figures/07_rag_triad_and_latency_comparison.svg",
    title: "07 — RAG Triad & Stage Latency Comparison (v1 vs. Optimized)",
    category: "RAG Triad",
    width: 1120,
    height: 510,
  },
  {
    path: "figures/08_admin_hitl_dashboard.png",
    title: "08 — Human-in-the-Loop (HITL) Admin Dashboard & Review Queue",
    category: "HITL Governance",
    width: 1024,
    height: 653,
  },
];

export const PDF_PRESENTATIONS = [
  {
    id: "architecture-deck",
    path: "docs/Motkarta_AI_Architecture presentation.pdf",
    title: "MOTKARTA — AI & RAG Architecture Presentation (7 Slides)",
    shortTitle: "7-Slide Architecture Deck (PDF)",
    summary: "Visual slide deck: Rådata, 18 independent sources, Forest methodology, Hybrid RAG, Guardrails & RAG Triad.",
  },
  {
    id: "first-pitch",
    path: "docs/Python final assignment first pitch.pdf",
    title: "Python AI End-Assignment — Original First Pitch (1 Page)",
    shortTitle: "Original First Pitch (PDF)",
    summary: "The initial one-page Autumn 2026 pitch proposing an unbiased Stockholm food map and 'An Concierge ;)'.",
  },
];

export const DATA_DOWNLOADS = [
  {
    path: "data/stockholm_food_places_scored.csv",
    title: "Scored ML Feature Table (3,192 venues × 41 features)",
    format: "CSV",
  },
  {
    path: "data/places_slice.json",
    title: "Stratified 271-Venue Slice + Full Catalog Summary",
    format: "JSON",
  },
  {
    path: "data/rag_provider_capture.json",
    title: "Live Cloudflare Vectorize + Hybrid RAG Capture (12 queries)",
    format: "JSON",
  },
  {
    path: "data/ranking_ab_experiment.json",
    title: "A/B Ranking Experiment (Popularity vs. Multi-Signal)",
    format: "JSON",
  },
  {
    path: "data/stockholm_food_excluded_chains.csv",
    title: "Commercial Chain Exclusion Audit Log",
    format: "CSV",
  },
  {
    path: "data/stockholm_food_duplicates.csv",
    title: "Deduplication Merge Audit Log",
    format: "CSV",
  },
  {
    path: "data/coverage_stats.json",
    title: "Stockholm District Coverage Statistics",
    format: "JSON",
  },
  {
    path: "data/catalog_freshness_report.json",
    title: "Catalog Freshness & Verification Report",
    format: "JSON",
  },
];
