# Initial Project Presentation — Python AI End-Assignment (Autumn 2026)

> **Origin Story (Rynell, Autumn 2026):** The original one-page pitch that kicked off Motkarta — starting from the challenge of building an unbiased Stockholm food map from open & municipal data, and proposing a RAG "Concierge" as a stretch goal.

---

## Original One-Page Proposal

### Challenge
> *How do I get data for Stockholm's all restaurants / coffee-shops / specialty coffee, so I can make an alternative, non-biased map view of all the different types of restaurants and where Google is aggressively leaving good ones out, and promoting bad ones for commercial reasons.*

To build an unbiased map of Stockholm restaurants and highlight spots that mainstream platforms miss, you need an independent data source that is not controlled by a single tech giant's curation or advertising algorithm.

### Open-Source and Public Data Sources
- **OpenStreetMap (OSM):** Use OSM as your foundational map layer. It is community-driven, free, and contains thousands of nodes for restaurants, cafés, and bars in Stockholm tagged with specific cuisines. You can query and extract this data using the **Overpass API**.
- **Swedish Official Registers:** Cross-reference business registration data (like Bolagsverket or public municipal food control registries from *Miljöförvaltningen* in Stockholm city) which legally tracks every licensed food establishment regardless of online popularity.
- **Local Food Blogs and Curators:** Integrate expert, non-algorithmic curation lists (such as independent regional guides like *Anders Husa*) to tag hidden gems or local favorites that commercial apps bury.

### Extraction and Mapping Strategy
- **Query Overpass Turbo:** Write an Overpass query for the bounding box of Stockholm (`amenity=restaurant` or `amenity=cafe`) to download raw GeoJSON data.
- **Collect Baseline Data:** Pull names, coordinates, opening hours, and street addresses from the open data.
- **Layer and Compare:** Plot your open-source dataset on an interactive map using tools like **Leaflet.js** or **Mapbox**. Run a comparison script against API samples from commercial mapping giants to flag discrepancies where great local spots exist in public registries or OSM but are missing from mainstream views.

### Stretch Goal
> *Possible add-ons to make it truly AI — RAG chat-bot, or as I would like to call it: **An Concierge ;)**.*

---

## From Initial Pitch → Final Shipped System

| Original Pitch Idea | What Was Built & Verified |
| :--- | :--- |
| **OpenStreetMap + Overpass API** | Full Stockholm ingestion pipeline with deterministic category normalization, deduplication, commercial chain exclusion, and a 22-vertex Stockholms stad boundary polygon (`motkarta/stockholm_boundary.py`). |
| **Swedish Official Registers (*Miljöförvaltningen*)** | Cross-referenced Stockholm municipal food-control & permit signals to verify real operating establishments independent of ad spend. |
| **Local Food Blogs & Curators (*Anders Husa*, etc.)** | Integrated **18 verified curated sources** (including White Guide, Michelin, Visit Stockholm Open API, Thatsup, and independent guides) powering **3,301 published independent venues**. |
| **Unbiased Alternative Map & Ranking** | Transparent multi-signal scoring (`transparent-scorer-v1.2`), Isolation Forest anomaly detection, A/B ranking evaluation (`+46%` cuisine diversity entropy, `100%` independent exposure), and 5-fold cross-validated `HistGradientBoostingRegressor` LTR. |
| **Stretch Goal: "An Concierge ;)" (RAG)** | Shipped end-to-end production **Hybrid Vector RAG Concierge** on Cloudflare Vectorize (`3,134+` 1,024-dim `@cf/baai/bge-m3` vectors), coordinate-grounded geography & waterfront search, RRF fusion (`k=60`), and constrained Gemma-4 synthesis with **zero hallucinations shipped**. |
