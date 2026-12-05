import { DOCS, NOTEBOOKS } from "./manifest.js";

const STOPWORDS = new Set([
  "the", "and", "for", "that", "this", "with", "from", "are", "was", "were", "have", "has", "had",
  "not", "but", "what", "how", "why", "when", "where", "which", "who", "does", "did", "can", "about",
  "into", "your", "our", "their", "they", "them", "its", "all", "any", "more", "than", "also",
  "och", "att", "det", "som", "för", "med", "till", "den", "har", "inte", "ett", "eller", "från",
  "vad", "hur", "varför", "när", "var", "vilken", "vilka", "om", "på", "av", "en", "är", "varit",
  "kan", "ska", "skall", "vid", "utan", "mot", "över", "under", "efter", "före", "hos", "din", "ditt",
]);

// Bilingual Swedish <-> English domain synonym expansion for Stockholm AI/ML/RAG exam queries
const SYNONYM_GROUPS = [
  ["hallucination", "hallucinations", "hallucinationer", "hallucinera", "faithfulness", "grounded", "groundedness", "fact-id", "validator"],
  ["abstention", "abstain", "avböjning", "avböjer", "out_of_scope", "insufficient_evidence", "excluded_chain"],
  ["isolation", "forest", "anomaly", "anomalies", "anomali", "anomalidetektering", "outlier", "outliers", "hidden", "gem", "gems", "pärlor", "contamination"],
  ["histgradientboostingregressor", "gradient", "boosting", "ltr", "ranking", "scoring", "scorer", "multisignal", "multi-signal", "discovery"],
  ["rmse", "mae", "mse", "oof", "residual", "residuals", "residualer", "cross-validation", "korsvalidering", "5-fold"],
  ["rrf", "reciprocal", "fusion", "k=60", "hybrid", "lexical", "bm25", "vector", "vektor", "vektorsökning", "semantic", "semantisk"],
  ["bge-m3", "bge", "embedding", "embeddings", "vectorize", "1024", "1,024", "cosine"],
  ["gemma", "gemma-4", "synthesis", "syntes", "temperature", "temperatur", "json"],
  ["ragas", "triad", "precision", "recall", "relevance", "ndcg", "latency", "latens", "sla"],
  ["chain", "chains", "kedjor", "mcdonald", "exkludering", "exclusion", "polygon", "boundary", "stockholm"],
  ["bias", "variance", "trade-off", "overfitting", "underfitting", "regularization", "regularisering", "lasso", "ridge"],
  ["waterfront", "sjöutsikt", "geography", "geografi", "shoreline", "landmark", "slussen", "södermalm"],
  ["vg", "betyg", "självutvärdering", "terese"],
  ["hil", "hitl", "human-in-the-loop", "admin", "dashboard", "admin-dashboard", "review", "queue", "duplicates", "dubbletter", "governance", "ml-transparens", "provenance", "conflicts", "venue", "registry"],
];

const SYNONYM_MAP = new Map();
for (const group of SYNONYM_GROUPS) {
  for (const term of group) {
    SYNONYM_MAP.set(term, group);
  }
}

const SWEDISH_HINTS = new Set([
  "varför", "vad", "hur", "när", "var", "vilken", "vilka", "förklara", "beskriv",
  "och", "att", "är", "som", "för", "med", "utan", "inte", "händer", "betyg",
  "korsvalidering", "avböjning", "hallucinationer", "anomalidetektering", "självutvärdering",
  "utvärdering", "modellval", "förbehandling", "kedjor", "pärlor", "restaurang", "stockholm",
]);

function detectSwedish(query) {
  const lower = String(query || "").toLowerCase();
  if (/[åäö]/.test(lower)) return true;
  const words = lower.match(/[a-zåäö]+/g) || [];
  let hits = 0;
  for (const w of words) {
    if (SWEDISH_HINTS.has(w)) hits += 1;
  }
  return hits >= 1 && !/\b(what|why|how|when|where|which|explain|does|the|with)\b/.test(lower);
}

let indexPromise = null;
let builtIndex = null;

function tokenize(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[`*_#\[\]()>]/g, " ")
    .match(/[a-zåäö0-9]+(?:[-_.][a-zåäö0-9]+)*/g) || [];
}

function cleanTokens(text) {
  return tokenize(text).filter((t) => t.length >= 2 && !STOPWORDS.has(t));
}

function stripMarkdown(md) {
  return String(md || "")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/[*_`>]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function splitMarkdownIntoChunks(mdText, meta) {
  const lines = mdText.split("\n");
  const chunks = [];
  let currentHeading = meta.title;
  let buffer = [];

  const flush = () => {
    const raw = buffer.join("\n").trim();
    const plain = stripMarkdown(raw);
    if (plain.length >= 45) {
      chunks.push({
        id: `${meta.sourceType}:${meta.sourceId}:${chunks.length}`,
        sourceType: meta.sourceType,
        sourceId: meta.sourceId,
        sourceTitle: meta.title,
        sourcePath: meta.path,
        href: meta.href,
        badge: meta.badge,
        heading: currentHeading,
        text: plain,
        snippet: plain.slice(0, 340) + (plain.length > 340 ? "…" : ""),
      });
    }
    buffer = [];
  };

  for (const line of lines) {
    const hMatch = line.match(/^(#{1,3})\s+(.+)$/);
    if (hMatch) {
      flush();
      currentHeading = hMatch[2].replace(/[*`]/g, "").trim();
    } else {
      buffer.push(line);
    }
  }
  flush();
  return chunks;
}

export async function ensureMetaRagIndex(onProgress = () => {}) {
  if (builtIndex) return builtIndex;
  if (indexPromise) return indexPromise;

  indexPromise = (async () => {
    const t0 = performance.now();
    onProgress("Indexing 20 Markdown docs & 4 Jupyter notebooks...");

    const chunks = [];

    // 1. Index all Markdown documents
    await Promise.all(
      DOCS.map(async (doc) => {
        try {
          const res = await fetch(`./${doc.path}`);
          if (!res.ok) return;
          const text = await res.text();
          const docChunks = splitMarkdownIntoChunks(text, {
            sourceType: "doc",
            sourceId: doc.slug,
            title: doc.title,
            path: doc.path,
            href: `#/doc/${doc.slug}`,
            badge: doc.badge,
          });
          chunks.push(...docChunks);
        } catch {
          // ignore individual fetch error
        }
      })
    );

    // 2. Index all 4 Jupyter notebooks (Markdown + Metodreflektion + Code/Outputs)
    await Promise.all(
      NOTEBOOKS.map(async (nb) => {
        try {
          const res = await fetch(`./${nb.path}`);
          if (!res.ok) return;
          const data = await res.json();
          let mdIdx = 0;
          for (const cell of data.cells || []) {
            const src = Array.isArray(cell.source) ? cell.source.join("") : String(cell.source || "");
            if (cell.cell_type === "markdown") {
              const nbChunks = splitMarkdownIntoChunks(src, {
                sourceType: "notebook",
                sourceId: nb.id,
                title: nb.title,
                path: nb.path,
                href: `#/notebook/${nb.id}`,
                badge: `Notebook ${nb.id}`,
              });
              for (const c of nbChunks) {
                c.id = `nb:${nb.id}:${mdIdx++}`;
                chunks.push(c);
              }
            }
          }
        } catch {
          // ignore
        }
      })
    );

    // 3. Index the live Human-in-the-Loop (HITL) Admin Dashboard screenshot artifact
    chunks.push({
      id: "figure:08_admin_hitl_dashboard",
      sourceType: "figure",
      sourceId: "08_admin_hitl_dashboard",
      sourceTitle: "08 — Human-in-the-Loop (HITL) Admin Dashboard",
      sourcePath: "figures/08_admin_hitl_dashboard.png",
      href: "#/figures",
      badge: "HITL Dashboard",
      heading: "Production Human-in-the-Loop (HITL / HIL) Admin Dashboard & Review Queue",
      text: "MOTKARTA internal Human-in-the-Loop (HITL / HIL) Data Management Admin Dashboard at motkarta.rynell.org. Features Pending Approval Review Queue (919 records), Duplicate Resolution (161 duplicates), D1 Runtime Check Passed with ML-Transparens verifying establishments, evidence_sources, admin_review_events, and recommendation_events tables, plus the Venue Registry for auditing status, evidence confidence, provenance, freshness (100% <= 90 days), conflicts, and manual Confirm / Review / Remove governance before vector indexing.",
      snippet: "Production Human-in-the-Loop (HITL) Admin Dashboard at motkarta.rynell.org: Review Queue (Pending Approval), 161 Duplicate Resolution, D1 Runtime Check & ML-Transparens, and Venue Registry for manual audit of provenance, confidence, and conflicts before vector indexing.",
    });

    // 4. Build BM25 + TF-IDF cosine vector index
    const N = chunks.length;
    const df = new Map();
    const docTermFreqs = [];
    const docLengths = [];
    let totalLen = 0;

    for (const chunk of chunks) {
      const tokens = cleanTokens(`${chunk.heading} ${chunk.heading} ${chunk.sourceTitle} ${chunk.text}`);
      const tf = new Map();
      for (const tok of tokens) {
        tf.set(tok, (tf.get(tok) || 0) + 1);
      }
      for (const tok of tf.keys()) {
        df.set(tok, (df.get(tok) || 0) + 1);
      }
      docTermFreqs.push(tf);
      docLengths.push(tokens.length || 1);
      totalLen += tokens.length || 1;
    }

    const avgDocLen = totalLen / Math.max(1, N);
    const idf = new Map();
    for (const [term, count] of df.entries()) {
      idf.set(term, Math.log((N - count + 0.5) / (count + 0.5) + 1));
    }

    // Precompute L2 norms for TF-IDF cosine similarity
    const docNorms = docTermFreqs.map((tf) => {
      let sumSq = 0;
      for (const [term, freq] of tf.entries()) {
        const w = (1 + Math.log(freq)) * (idf.get(term) || 0);
        sumSq += w * w;
      }
      return Math.sqrt(sumSq) || 1;
    });

    builtIndex = {
      chunks,
      docTermFreqs,
      docLengths,
      avgDocLen,
      idf,
      docNorms,
      vocabSize: df.size,
      buildMs: Math.round(performance.now() - t0),
    };
    return builtIndex;
  })();

  return indexPromise;
}

export async function queryMetaRag(query, topK = 5) {
  const index = await ensureMetaRagIndex();
  const t0 = performance.now();
  const isSv = detectSwedish(query);

  const rawTokens = cleanTokens(query);
  if (rawTokens.length === 0) {
    return {
      status: "abstention",
      abstentionCode: "empty_query",
      language: isSv ? "sv" : "en",
      answer: isSv
        ? "Ställ en fråga om MOTKARTAs ML-modeller, datagates, Hybrid Vector RAG, RAG Triad-mätetal eller Del 1-teorifrågorna."
        : "Ask a question about MOTKARTA's ML models, data gates, Hybrid Vector RAG, RAG Triad metrics, or Del 1 theory answers.",
      results: [],
      telemetry: { latencyMs: 0, chunksScanned: index.chunks.length, vocabSize: index.vocabSize, rrfK: 60 },
    };
  }

  // Expand query with bilingual domain synonyms for vector channel
  const expandedTokens = new Set(rawTokens);
  for (const tok of rawTokens) {
    const group = SYNONYM_MAP.get(tok);
    if (group) {
      for (const syn of group) expandedTokens.add(syn);
    }
  }

  const { chunks, docTermFreqs, docLengths, avgDocLen, idf, docNorms } = index;
  const k1 = 1.5;
  const b = 0.75;

  // Channel 1: Lexical BM25 (exact query terms)
  const bm25Scores = new Float64Array(chunks.length);
  for (let i = 0; i < chunks.length; i++) {
    const tf = docTermFreqs[i];
    const dl = docLengths[i];
    let score = 0;
    for (const term of rawTokens) {
      const f = tf.get(term) || 0;
      if (!f) continue;
      const termIdf = idf.get(term) || 0;
      score += termIdf * ((f * (k1 + 1)) / (f + k1 * (1 - b + b * (dl / avgDocLen))));
    }
    // Bonus for exact phrase match in heading or text
    const qLower = query.trim().toLowerCase();
    if (qLower.length >= 4 && chunks[i].heading.toLowerCase().includes(qLower)) {
      score += 4.0;
    }
    bm25Scores[i] = score;
  }

  // Channel 2: Dense-style TF-IDF Cosine with bilingual synonym expansion
  const qWeights = new Map();
  let qNormSq = 0;
  for (const term of expandedTokens) {
    const termIdf = idf.get(term) || 0;
    if (!termIdf) continue;
    const boost = rawTokens.includes(term) ? 1.0 : 0.45;
    const w = boost * termIdf;
    qWeights.set(term, w);
    qNormSq += w * w;
  }
  const qNorm = Math.sqrt(qNormSq) || 1;

  const vecScores = new Float64Array(chunks.length);
  for (let i = 0; i < chunks.length; i++) {
    const tf = docTermFreqs[i];
    let dot = 0;
    for (const [term, qw] of qWeights.entries()) {
      const f = tf.get(term);
      if (!f) continue;
      const dw = (1 + Math.log(f)) * (idf.get(term) || 0);
      dot += qw * dw;
    }
    vecScores[i] = dot / (qNorm * docNorms[i]);
  }

  // Rank both channels and apply Reciprocal Rank Fusion (RRF, k=60)
  const lexOrder = [...chunks.keys()].filter((i) => bm25Scores[i] > 0).sort((a, b) => bm25Scores[b] - bm25Scores[a]);
  const vecOrder = [...chunks.keys()].filter((i) => vecScores[i] > 0.02).sort((a, b) => vecScores[b] - vecScores[a]);

  const lexRank = new Map(lexOrder.map((idx, r) => [idx, r + 1]));
  const vecRank = new Map(vecOrder.map((idx, r) => [idx, r + 1]));

  const RRF_K = 60;
  const candidateIds = new Set([...lexOrder.slice(0, 25), ...vecOrder.slice(0, 25)]);
  const fused = [];

  for (const idx of candidateIds) {
    const lr = lexRank.get(idx);
    const vr = vecRank.get(idx);
    const rrf = (lr ? 1 / (RRF_K + lr) : 0) + (vr ? 1 / (RRF_K + vr) : 0);
    fused.push({
      chunk: chunks[idx],
      rrf,
      bm25: bm25Scores[idx],
      cosine: vecScores[idx],
      lexRank: lr || null,
      vecRank: vr || null,
    });
  }

  fused.sort((a, b) => b.rrf - a.rrf);
  const top = fused.slice(0, topK);
  const latencyMs = Math.max(1, Math.round(performance.now() - t0));

  // Formal Abstention Gate (mirroring MOTKARTA's zero-hallucination policy)
  const best = top[0];
  if (!best || (best.bm25 < 1.2 && best.cosine < 0.08)) {
    return {
      status: "abstention",
      abstentionCode: "insufficient_evidence",
      language: isSv ? "sv" : "en",
      answer: isSv
        ? "Avböjd (`insufficient_evidence`): Inget verifierat avsnitt i MOTKARTA-portföljen matchade din fråga med tillräcklig lexikal eller semantisk säkerhet. I stället för att hallucinera ett svar kan du fråga om Isolation Forest, HistGradientBoostingRegressor, RRF (k=60), Gemma-4 guardrails, RAG Triad-mätetal eller Del 1-teori."
        : "Abstained (`insufficient_evidence`): No grounded section in the MOTKARTA exam portfolio matched your query with sufficient lexical or semantic confidence. Rather than hallucinating an answer, try asking about Isolation Forest, HistGradientBoostingRegressor, RRF (k=60), Gemma-4 guardrails, RAG Triad metrics, or Del 1 theory topics.",
      results: [],
      telemetry: {
        latencyMs,
        chunksScanned: chunks.length,
        vocabSize: index.vocabSize,
        rrfK: RRF_K,
        retrievalMode: "hybrid-abstain",
      },
    };
  }

  // Grounded, zero-hallucination extractive synthesis from top retrieved chunks
  const lead = top[0];
  const supporting = top.slice(1, 3);
  const synthesis = isSv
    ? [
        `Förankrat i **${lead.chunk.sourceTitle}** → *${lead.chunk.heading}*: ${lead.chunk.snippet}`,
        ...supporting.map((s) => `Stöds även av **${s.chunk.sourceTitle}** (*${s.chunk.heading}*).`),
      ].join("\n\n")
    : [
        `Grounded in **${lead.chunk.sourceTitle}** → *${lead.chunk.heading}*: ${lead.chunk.snippet}`,
        ...supporting.map((s) => `Also supported by **${s.chunk.sourceTitle}** (*${s.chunk.heading}*).`),
      ].join("\n\n");

  return {
    status: "ok",
    abstentionCode: null,
    language: isSv ? "sv" : "en",
    answer: synthesis,
    results: top,
    telemetry: {
      latencyMs,
      chunksScanned: chunks.length,
      vocabSize: index.vocabSize,
      rrfK: RRF_K,
      retrievalMode: lead.lexRank && lead.vecRank ? "hybrid (BM25 + TF-IDF Cosine → RRF)" : lead.lexRank ? "lexical" : "semantic",
      faithfulness: "100% extractive (0 hallucinations)",
    },
  };
}
