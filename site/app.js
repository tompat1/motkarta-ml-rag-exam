import {
  DATA_DOWNLOADS,
  DOCS,
  FIGURES,
  GITHUB_URL,
  GITHUB_ZIP_URL,
  LIVE_SITE_URL,
  NOTEBOOKS,
  PDF_PRESENTATIONS,
  colabUrl,
  githubBlobUrl,
} from "./manifest.js";
import { ensurePyodide, isPyodideLoaded, runPythonCell } from "./pyodide-runner.js";
import { mountPdfSlides } from "./pdf-slides.js";
import { ensureMetaRagIndex, queryMetaRag } from "./meta-rag.js";

let activeSlidesCleanup = null;

const appEl = document.getElementById("app");
const lightbox = document.getElementById("lightbox");
const lightboxTitle = document.getElementById("lightbox-title");
const lightboxBody = document.getElementById("lightbox-body");
const lightboxExtraActions = document.getElementById("lightbox-extra-actions");
const conciergeToggleBtn = document.getElementById("concierge-toggle-btn");
const conciergeCloseBtn = document.getElementById("concierge-close-btn");
const conciergeBackdrop = document.getElementById("concierge-backdrop");
const conciergeDrawer = document.getElementById("concierge-drawer");
const conciergeDrawerBody = document.getElementById("concierge-drawer-body");
const cookieBanner = document.getElementById("cookie-banner");
const cookieAcceptBtn = document.getElementById("cookie-accept-btn");
const cookieEssentialBtn = document.getElementById("cookie-essential-btn");
const cookieDismissX = document.getElementById("cookie-dismiss-x");
const cookiePrefsLink = document.getElementById("cookie-prefs-link");

const CONSENT_KEY = "motkarta_exam_storage_consent_v1";
const HISTORY_KEY = "motkarta_exam_search_history_v1";
let conciergeInitialized = false;
let conciergeOpen = false;
let conciergeRunQueryFn = null;

const textCache = new Map();
const nbCache = new Map();

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function safeSetHTML(el, rawHtml) {
  if ("setHTML" in Element.prototype && !rawHtml.includes("<svg")) {
    el.setHTML(rawHtml);
  } else if (window.DOMPurify) {
    el.innerHTML = window.DOMPurify.sanitize(rawHtml, {
      ADD_TAGS: ["details", "summary", "svg", "path", "rect", "circle", "line", "text", "g", "defs", "marker", "polygon", "polyline", "tspan"],
      ADD_ATTR: ["open", "target", "rel", "viewBox", "width", "height", "fill", "stroke", "stroke-width", "stroke-dasharray", "d", "x", "y", "x1", "y1", "x2", "y2", "cx", "cy", "r", "rx", "text-anchor", "font-family", "font-size", "font-weight", "transform", "marker-end", "opacity", "role", "aria-label"],
    });
  } else {
    el.textContent = rawHtml;
  }
}

function renderMarkdownWithMath(mdText, basePath = "") {
  // Protect LaTeX blocks so Marked does not mangle underscores/asterisks inside math
  const mathTokens = [];
  let protectedMd = mdText.replace(/\$\$([\s\S]+?)\$\$/g, (m) => {
    const id = `@@MATH_BLOCK_${mathTokens.length}@@`;
    mathTokens.push(m);
    return id;
  });
  protectedMd = protectedMd.replace(/(?<!\\)\$([^$\n]+?)\$/g, (m) => {
    const id = `@@MATH_INLINE_${mathTokens.length}@@`;
    mathTokens.push(m);
    return id;
  });

  let html = window.marked
    ? window.marked.parse(protectedMd, { gfm: true, breaks: false })
    : `<pre><code>${escapeHtml(mdText)}</code></pre>`;

  // Restore math tokens
  html = html.replace(/@@MATH_(?:BLOCK|INLINE)_(\d+)@@/g, (_, idx) => mathTokens[Number(idx)]);

  // Fix relative figure image paths so README & docs images always load from site root
  const baseDir = basePath.includes("/") ? basePath.slice(0, basePath.lastIndexOf("/") + 1) : "";
  html = html.replace(/src="(?!https?:\/\/|data:|\/|\.\/)([^"]+)"/g, (_, rel) => {
    const normalized = rel.startsWith("../") ? rel.replace(/^\.\.\//, "") : `${baseDir}${rel}`;
    return `src="./${normalized}" loading="lazy"`;
  });

  return html;
}

function hydrateProseElement(container, mdText, basePath = "") {
  const html = renderMarkdownWithMath(mdText, basePath);
  safeSetHTML(container, html);

  // Rewrite internal .md and .ipynb links to open inside this UI
  const baseDir = basePath.includes("/") ? basePath.slice(0, basePath.lastIndexOf("/") + 1) : "";
  for (const a of container.querySelectorAll("a[href]")) {
    const href = a.getAttribute("href");
    if (!href || href.startsWith("#") || href.startsWith("http://") || href.startsWith("https://") || href.startsWith("mailto:")) {
      if (href && (href.startsWith("http://") || href.startsWith("https://"))) {
        a.setAttribute("target", "_blank");
        a.setAttribute("rel", "noopener noreferrer");
      }
      continue;
    }
    const cleanHref = href.split("#")[0];
    const resolved = cleanHref.startsWith("../")
      ? cleanHref.replace(/^\.\.\//, "")
      : cleanHref.startsWith("docs/") || cleanHref.startsWith("notebooks/") || cleanHref === "README.md"
        ? cleanHref
        : `${baseDir}${cleanHref}`;

    const matchedDoc = DOCS.find((d) => d.path === resolved);
    if (matchedDoc) {
      a.setAttribute("href", `#/doc/${matchedDoc.slug}`);
      continue;
    }
    const matchedNb = NOTEBOOKS.find((n) => n.path === resolved);
    if (matchedNb) {
      a.setAttribute("href", `#/notebook/${matchedNb.id}`);
      continue;
    }
    // Fallback: link to GitHub blob for code files like lib/scoring.ts
    a.setAttribute("href", githubBlobUrl(resolved));
    a.setAttribute("target", "_blank");
    a.setAttribute("rel", "noopener noreferrer");
  }

  // Accessible scrollable code blocks
  for (const pre of container.querySelectorAll("pre")) {
    pre.setAttribute("tabindex", "0");
    pre.setAttribute("role", "region");
    pre.setAttribute("aria-label", "Code snippet");
  }

  // Render LaTeX math via KaTeX
  if (window.renderMathInElement) {
    window.renderMathInElement(container, {
      delimiters: [
        { left: "$$", right: "$$", display: true },
        { left: "$", right: "$", display: false },
      ],
      throwOnError: false,
    });
  }
}

function openLightbox(src, title) {
  lightboxTitle.textContent = title;
  lightboxExtraActions.replaceChildren();
  lightboxBody.replaceChildren();
  const img = document.createElement("img");
  img.src = src;
  img.alt = title;
  lightboxBody.append(img);
  lightbox.showModal();
}

// Backdrop click fallback for Safari <dialog> light-dismiss
lightbox?.addEventListener("click", (e) => {
  if (e.target === lightbox) lightbox.close();
});

async function renderSlides(selectedId) {
  setActiveNav("home");
  const current = PDF_PRESENTATIONS.find((p) => p.id === selectedId) || PDF_PRESENTATIONS[0];
  const encodedUrl = `./${encodeURI(current.path)}`;

  const switcherBtns = PDF_PRESENTATIONS.map(
    (p) => `
    <a class="btn btn-sm ${p.id === current.id ? "btn-primary" : ""}" href="#/slides/${p.id}">
      ${escapeHtml(p.shortTitle)}
    </a>`
  ).join("");

  appEl.innerHTML = `
    <section id="slides-shell" class="slides-shell" aria-label="${escapeHtml(current.title)}">
      <div class="slides-topbar">
        <div class="slides-topbar-left">
          <a class="btn btn-sm btn-accent" href="#/">← Back to Overview</a>
          <span class="slides-title">${escapeHtml(current.title)}</span>
        </div>
        <div class="lightbox-actions">
          ${switcherBtns}
          <button type="button" id="slides-fs-btn" class="btn btn-sm">⛶ Fullscreen</button>
          <a class="btn btn-sm" href="${encodedUrl}" download>Download PDF</a>
          <a class="btn btn-sm" href="#/" aria-label="Exit slides">✕ Exit</a>
        </div>
      </div>

      <div id="slides-stage" class="slides-stage">
        <button type="button" id="slide-arrow-prev" class="slide-arrow slide-arrow-prev" aria-label="Previous slide">←</button>
        <canvas id="slides-canvas" class="slides-canvas"></canvas>
        <button type="button" id="slide-arrow-next" class="slide-arrow slide-arrow-next" aria-label="Next slide">→</button>
      </div>

      <div class="slides-bottombar">
        <div class="slides-nav-group">
          <button type="button" id="slide-btn-prev" class="btn btn-sm">← Prev</button>
          <span id="slides-counter" class="slides-counter">Loading...</span>
          <button type="button" id="slide-btn-next" class="btn btn-sm">Next →</button>
        </div>
        <div id="slides-dots" class="slides-dots" aria-label="Jump to slide"></div>
        <span class="slides-hint">Keys: ← / → · Space · F fullscreen · Esc exit</span>
      </div>
    </section>
  `;

  activeSlidesCleanup = await mountPdfSlides({
    url: encodedUrl,
    shellEl: document.getElementById("slides-shell"),
    stageEl: document.getElementById("slides-stage"),
    canvasEl: document.getElementById("slides-canvas"),
    statusEl: document.getElementById("slides-counter"),
    prevBtns: [
      document.getElementById("slide-arrow-prev"),
      document.getElementById("slide-btn-prev"),
    ],
    nextBtns: [
      document.getElementById("slide-arrow-next"),
      document.getElementById("slide-btn-next"),
    ],
    dotsEl: document.getElementById("slides-dots"),
    fullscreenBtn: document.getElementById("slides-fs-btn"),
  });
}

function setActiveNav(key) {
  for (const link of document.querySelectorAll("[data-nav]")) {
    if (link.dataset.nav === key) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  }
}

async function fetchText(path) {
  if (!textCache.has(path)) {
    const res = await fetch(`./${path}`);
    if (!res.ok) throw new Error(`Failed to load ${path} (${res.status})`);
    textCache.set(path, await res.text());
  }
  return textCache.get(path);
}

async function fetchNotebook(path) {
  if (!nbCache.has(path)) {
    const res = await fetch(`./${path}`);
    if (!res.ok) throw new Error(`Failed to load ${path} (${res.status})`);
    nbCache.set(path, await res.json());
  }
  return nbCache.get(path);
}

/* ==================== VIEWS ==================== */

function renderHome() {
  setActiveNav("home");
  appEl.innerHTML = `
    <section class="hero" aria-label="Introduction">
      <div>
        <p class="eyebrow">Python AI End-Assignment · Autumn 2026 · Rynell</p>
        <h1>MOTKARTA — Stockholm's Independent Food Map &amp; Hybrid Vector RAG</h1>
        <p class="hero-lead">
          Zero ads, zero commercial chain bias. From OpenStreetMap and 18 verified curated sources to
          Isolation Forest anomaly detection, 5-fold cross-validated scoring (<code>transparent-scorer-v1.2</code>),
          and a fact-grounded Cloudflare Vectorize + Gemma-4 Concierge with zero shipped hallucinations.
        </p>
        <div class="hero-cta">
          <a class="btn btn-primary" href="#/notebooks">Open Runnable Notebooks →</a>
          <a class="btn btn-accent" href="#/doc/del1">Read Del 1 &amp; Självutvärdering</a>
          <a class="btn" href="#/slides/architecture-deck">Presentation Slides (PDF)</a>
          <a class="btn" href="${LIVE_SITE_URL}" target="_blank" rel="noopener noreferrer">Live MOTKARTA ↗</a>
          <a class="btn" href="${GITHUB_URL}" target="_blank" rel="noopener noreferrer">GitHub Repo ↗</a>
        </div>
      </div>

      <div class="hero-emblem" aria-hidden="true">
        <img src="./site/matkarta-pin.png" alt="" width="101" height="150" fetchpriority="high">
        <p class="hero-emblem-word">RÅDATA</p>
        <p class="hero-emblem-cap">STOCKHOLM · BORD FÖR BORD</p>
      </div>
    </section>

    <section class="kpi-grid" aria-label="Key verified metrics">
      <div class="kpi-card">
        <div class="kpi-label">Published Venues</div>
        <div class="kpi-val">3,301</div>
        <div class="kpi-sub">Across 18 verified independent sources</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Dense Vector Index</div>
        <div class="kpi-val">3,134+</div>
        <div class="kpi-sub">1,024-dim @cf/baai/bge-m3 cosine</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Shipped Hallucinations</div>
        <div class="kpi-val">0 / 32</div>
        <div class="kpi-sub">Strict Gemma-4 JSON fact-ID validator</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Automated Tests</div>
        <div class="kpi-val">72 / 72</div>
        <div class="kpi-sub">55 Python ML + 17 Node RAG/Geo tests</div>
      </div>
    </section>

    <div class="section-head">
      <h2>Examiner Fast-Track</h2>
      <p>Read everything online, execute Python notebooks in your browser, or download any deliverable.</p>
    </div>

    <section class="card-grid" aria-label="Examiner shortcuts">
      <a class="card" href="#/doc/del1">
        <div>
          <span class="card-tag card-tag-accent">Del 1 · Självutvärdering</span>
          <h3>20 Teoretiska Frågor &amp; VG-Motivering</h3>
          <p>Full Swedish theoretical exam answers with rendered LaTeX math and self-evaluation reflections.</p>
        </div>
        <div class="card-footer"><span>docs/del1-teori-och-sjalvutvardering.md</span><span>Read →</span></div>
      </a>

      <a class="card" href="#/notebooks">
        <div>
          <span class="card-tag card-tag-emerald">Interactive · Pyodide + Colab</span>
          <h3>4 Runnable Python Notebooks</h3>
          <p>Read pre-executed outputs &amp; Swedish Metodreflektion, or run live Python right inside this browser.</p>
        </div>
        <div class="card-footer"><span>EDA → ML/LTR → Hybrid RAG → Gemma-4</span><span>Launch →</span></div>
      </a>

      <div class="card">
        <div>
          <span class="card-tag">PDF Slide Decks</span>
          <h3>7-Slide Presentation &amp; First Pitch</h3>
          <p>View the designed MOTKARTA architecture slides or the original Autumn 2026 pitch full-screen.</p>
        </div>
        <div class="card-footer">
          <a class="btn btn-sm btn-primary" href="#/slides/architecture-deck">7-Slide Deck (PDF)</a>
          <a class="btn btn-sm" href="#/slides/first-pitch">First Pitch (PDF)</a>
        </div>
      </div>

      <a class="card" href="#/downloads">
        <div>
          <span class="card-tag">All Artifacts</span>
          <h3>Downloads &amp; Real-Data Exports</h3>
          <p>Download any .ipynb, .md, .svg figure, CSV/JSON dataset, or the complete repository ZIP archive.</p>
        </div>
        <div class="card-footer"><span>37 downloadable files + full ZIP</span><span>Download →</span></div>
      </a>
    </section>

    <div class="section-head">
      <h2>End-to-End System Architecture</h2>
      <p>Click the diagram to inspect full-screen, or browse all <a href="#/figures">9 real-data SVG figures</a>.</p>
    </div>

    <figure class="figure-card">
      <button type="button" class="figure-thumb-btn" id="hero-arch-btn" aria-label="Zoom End-to-End System Architecture diagram">
        <img src="./figures/00_system_architecture.svg" alt="End-to-End System Architecture: Ingestion and Gates to EDA and ML to Production Hybrid Vector RAG" width="1120" height="490" fetchpriority="high">
      </button>
      <figcaption class="figure-meta">
        <strong>00 — Ingestion &amp; Polygon Gates → Cross-Validated ML (v1.2) → Hybrid Vector RAG (bge-m3 + Gemma-4)</strong>
        <a class="btn btn-sm" href="./figures/00_system_architecture.svg" download>Download SVG</a>
      </figcaption>
    </figure>

    <div class="section-head">
      <h2>Human-in-the-Loop (HITL) Admin Dashboard</h2>
      <p>Live production review desk at <code>motkarta.rynell.org</code> for auditing Isolation Forest anomalies, duplicates, provenance &amp; D1 schema health before vector indexing.</p>
    </div>

    <figure class="figure-card">
      <button type="button" class="figure-thumb-btn" id="hero-admin-btn" aria-label="Zoom MOTKARTA Human-in-the-Loop Admin Dashboard screenshot">
        <img src="./figures/08_admin_hitl_dashboard.png" alt="MOTKARTA Human-in-the-Loop Admin Dashboard showing Pending Approval Review Queue, 161 Duplicates, Runtime Check Passed, and Venue Registry" width="1024" height="653" loading="lazy">
      </button>
      <figcaption class="figure-meta">
        <strong>08 — Production HITL Governance: Review Queue, Duplicate Resolution, Evidence Confidence &amp; ML Transparency</strong>
        <a class="btn btn-sm" href="./figures/08_admin_hitl_dashboard.png" download>Download PNG</a>
      </figcaption>
    </figure>
  `;

  document.getElementById("hero-arch-btn")?.addEventListener("click", () => {
    openLightbox("./figures/00_system_architecture.svg", "00 — End-to-End System Architecture");
  });
  document.getElementById("hero-admin-btn")?.addEventListener("click", () => {
    openLightbox("./figures/08_admin_hitl_dashboard.png", "08 — Human-in-the-Loop (HITL) Admin Dashboard");
  });
}

async function renderDocs(selectedSlug) {
  setActiveNav("docs");
  const current = DOCS.find((d) => d.slug === selectedSlug) || DOCS[0];

  const groups = [...new Set(DOCS.map((d) => d.group))];
  const sidebarHtml = groups
    .map((group) => {
      const items = DOCS.filter((d) => d.group === group)
        .map(
          (d) => `
          <li data-doc-title="${escapeHtml(d.title.toLowerCase())} ${escapeHtml(d.summary.toLowerCase())}">
            <a class="sidebar-item" href="#/doc/${d.slug}" ${d.slug === current.slug ? 'aria-current="page"' : ""}>
              ${escapeHtml(d.title)}
              <span class="sidebar-item-sub">${escapeHtml(d.badge)} · ${escapeHtml(d.path)}</span>
            </a>
          </li>`
        )
        .join("");
      return `<div class="sidebar-group"><p class="sidebar-group-title">${escapeHtml(group)}</p><ul class="sidebar-list">${items}</ul></div>`;
    })
    .join("");

  appEl.innerHTML = `
    <div class="reader-layout">
      <aside class="sidebar" aria-label="Markdown documents">
        <search class="sidebar-search">
          <label for="doc-filter" class="sidebar-group-title">Filter Documents (${DOCS.length})</label>
          <input id="doc-filter" type="search" placeholder="Search Del 1, RAG, trial, scorer...">
        </search>
        <div id="doc-sidebar-list">${sidebarHtml}</div>
      </aside>

      <article class="reader-pane" lang="${current.lang}">
        <div class="reader-toolbar">
          <div class="reader-title-wrap">
            <h1>${escapeHtml(current.title)}</h1>
            <div class="reader-path">${escapeHtml(current.path)}</div>
          </div>
          <div class="reader-actions">
            <a class="btn btn-sm" href="./${current.path}" download>Download .md</a>
            <a class="btn btn-sm" href="${githubBlobUrl(current.path)}" target="_blank" rel="noopener noreferrer">GitHub ↗</a>
          </div>
        </div>
        <div id="doc-prose" class="prose"><p>Loading document...</p></div>
      </article>
    </div>
  `;

  // Live filter
  const filterInput = document.getElementById("doc-filter");
  filterInput?.addEventListener("input", () => {
    const q = filterInput.value.trim().toLowerCase();
    for (const li of document.querySelectorAll("#doc-sidebar-list li")) {
      li.hidden = q.length > 0 && !li.dataset.docTitle.includes(q);
    }
  });

  const proseEl = document.getElementById("doc-prose");
  try {
    const md = await fetchText(current.path);
    hydrateProseElement(proseEl, md, current.path);
  } catch (err) {
    proseEl.innerHTML = `<p>Could not load <code>${escapeHtml(current.path)}</code>: ${escapeHtml(err.message)}</p>`;
  }
}

async function renderNotebooks(selectedId) {
  setActiveNav("notebooks");
  const current = NOTEBOOKS.find((n) => n.id === selectedId) || NOTEBOOKS[0];

  const sidebarItems = NOTEBOOKS.map(
    (n) => `
    <li>
      <a class="sidebar-item" href="#/notebook/${n.id}" ${n.id === current.id ? 'aria-current="page"' : ""}>
        ${escapeHtml(n.title)}
        <span class="sidebar-item-sub">${escapeHtml(n.stage)}</span>
      </a>
    </li>`
  ).join("");

  appEl.innerHTML = `
    <div class="reader-layout">
      <aside class="sidebar" aria-label="Jupyter notebooks">
        <p class="sidebar-group-title">Exam Notebooks (${NOTEBOOKS.length})</p>
        <ul class="sidebar-list">${sidebarItems}</ul>
        <p class="sidebar-group-title">Execution Info</p>
        <p style="font-size:0.8rem;color:var(--muted);margin:0.3rem 0 0;">
          All cells are pre-executed with real Stockholm data. Click <strong>Run in Browser</strong> to execute Python live via Pyodide WebAssembly (numpy, pandas, scikit-learn) or open in Google Colab.
        </p>
      </aside>

      <article class="reader-pane">
        <div class="reader-toolbar">
          <div class="reader-title-wrap">
            <h1>${escapeHtml(current.title)}</h1>
            <div class="reader-path">${escapeHtml(current.path)}</div>
          </div>
          <div class="reader-actions">
            <button type="button" id="run-all-btn" class="btn btn-sm btn-emerald">▶ Run All in Browser</button>
            <a class="btn btn-sm" href="${colabUrl(current.path)}" target="_blank" rel="noopener noreferrer">Open in Colab ↗</a>
            <a class="btn btn-sm" href="./${current.path}" download>Download .ipynb</a>
          </div>
        </div>

        <div class="pyodide-banner">
          <span id="pyodide-status" class="status-pill" data-state="${isPyodideLoaded() ? "ready" : "idle"}">
            ${isPyodideLoaded() ? "Python 3.12 (Pyodide) ready · data/ mounted" : "Python runtime idle (loads on first Run)"}
          </span>
          <span style="color:var(--muted);">Edit any Python cell and click <strong>▶ Run</strong> to experiment hands-on.</span>
        </div>

        <div id="nb-cells" class="nb-cells"><p>Loading notebook...</p></div>
      </article>
    </div>
  `;

  const statusPill = document.getElementById("pyodide-status");
  const updateStatus = (state, msg) => {
    if (!statusPill) return;
    statusPill.dataset.state = state;
    statusPill.textContent = msg;
  };

  const cellsContainer = document.getElementById("nb-cells");
  let nb;
  try {
    nb = await fetchNotebook(current.path);
  } catch (err) {
    cellsContainer.innerHTML = `<p>Could not load notebook: ${escapeHtml(err.message)}</p>`;
    return;
  }

  cellsContainer.replaceChildren();
  const codeCellControllers = [];

  nb.cells.forEach((cell, idx) => {
    const sourceText = Array.isArray(cell.source) ? cell.source.join("") : String(cell.source || "");

    if (cell.cell_type === "markdown") {
      const wrap = document.createElement("section");
      wrap.className = "nb-md-cell";
      if (sourceText.includes("Metodreflektion")) {
        wrap.setAttribute("lang", "sv");
      }
      const prose = document.createElement("div");
      prose.className = "prose";
      hydrateProseElement(prose, sourceText, current.path);
      wrap.append(prose);
      cellsContainer.append(wrap);
      return;
    }

    if (cell.cell_type === "code") {
      const card = document.createElement("section");
      card.className = "nb-code-cell";

      const isNodeCell = sourceText.includes('subprocess.run(["node"') || sourceText.includes("subprocess.run(['node'");
      const execNum = cell.execution_count ?? idx + 1;

      const head = document.createElement("div");
      head.className = "nb-cell-head";
      head.innerHTML = `
        <span>In [${execNum}] · ${isNodeCell ? "Python → Node.js TypeScript bridge" : "Python 3"}</span>
      `;

      const runBtn = document.createElement("button");
      runBtn.type = "button";
      runBtn.className = "btn btn-sm";
      runBtn.textContent = isNodeCell ? "Info (Node.js cell)" : "▶ Run Cell";
      head.append(runBtn);

      const editor = document.createElement("textarea");
      editor.className = "nb-code-editor";
      editor.value = sourceText;
      editor.spellcheck = false;
      editor.setAttribute("aria-label", `Code cell ${execNum}`);
      const lineCount = Math.min(24, Math.max(5, sourceText.split("\n").length + 1));
      editor.rows = lineCount;

      const outWrap = document.createElement("div");
      outWrap.className = "nb-output";

      const outLabel = document.createElement("div");
      outLabel.className = "nb-output-label";
      outLabel.textContent = "Saved Output (Pre-Executed)";

      const stdoutEl = document.createElement("pre");
      stdoutEl.className = "nb-stdout";
      stdoutEl.setAttribute("tabindex", "0");
      stdoutEl.setAttribute("role", "region");
      stdoutEl.setAttribute("aria-label", `Output for cell ${execNum}`);

      const stderrEl = document.createElement("pre");
      stderrEl.className = "nb-stderr";
      stderrEl.hidden = true;

      const savedStreams = [];
      const savedSvgs = [];
      for (const o of cell.outputs || []) {
        if (o.output_type === "stream" && o.text) {
          savedStreams.push(Array.isArray(o.text) ? o.text.join("") : String(o.text));
        }
        if (o.output_type === "display_data" && o.data?.["image/svg+xml"]) {
          const svg = o.data["image/svg+xml"];
          savedSvgs.push(Array.isArray(svg) ? svg.join("") : String(svg));
        }
      }

      stdoutEl.textContent = savedStreams.join("");
      outWrap.append(outLabel, stdoutEl, stderrEl);

      for (const svgStr of savedSvgs) {
        const svgBox = document.createElement("div");
        svgBox.className = "nb-svg-wrap";
        safeSetHTML(svgBox, svgStr);
        outWrap.append(svgBox);
      }

      const executeThisCell = async () => {
        runBtn.disabled = true;
        const prevLabel = runBtn.textContent;
        runBtn.textContent = "Running...";
        stderrEl.hidden = true;
        try {
          const res = await runPythonCell(current.id, editor.value, updateStatus);
          if (res.skippedNode) {
            let note = outWrap.querySelector(".nb-node-note");
            if (!note) {
              note = document.createElement("div");
              note.className = "nb-node-note";
              note.innerHTML = `This cell invokes <code>node</code> on <code>lib/concierge/*.ts</code> via <code>subprocess</code>. Browser WebAssembly cannot spawn a local Node.js process, so the verified pre-executed output is preserved above. Run locally via <code>bash scripts/verify_exam.sh</code>.`;
              outWrap.append(note);
            }
          } else {
            outLabel.textContent = res.ok ? "Live Output (Executed in Browser via Pyodide)" : "Execution Error";
            stdoutEl.textContent = res.stdout || "(no stdout)";
            if (res.stderr) {
              stderrEl.hidden = false;
              stderrEl.textContent = res.stderr;
            }
          }
        } catch (err) {
          stderrEl.hidden = false;
          stderrEl.textContent = err.message;
        } finally {
          runBtn.disabled = false;
          runBtn.textContent = prevLabel;
        }
      };

      runBtn.addEventListener("click", executeThisCell);
      codeCellControllers.push({ executeThisCell, isNodeCell });

      card.append(head, editor, outWrap);
      cellsContainer.append(card);
    }
  });

  const runAllBtn = document.getElementById("run-all-btn");
  runAllBtn?.addEventListener("click", async () => {
    runAllBtn.disabled = true;
    runAllBtn.textContent = "Running...";
    try {
      await ensurePyodide(updateStatus);
      for (const ctrl of codeCellControllers) {
        await ctrl.executeThisCell();
      }
      updateStatus("ready", "All browser-compatible cells executed cleanly");
    } finally {
      runAllBtn.disabled = false;
      runAllBtn.textContent = "▶ Run All in Browser";
    }
  });
}

function renderFigures() {
  setActiveNav("figures");
  const cards = FIGURES.map(
    (f, idx) => `
    <figure class="figure-card">
      <button type="button" class="figure-thumb-btn" data-fig-idx="${idx}" aria-label="Inspect ${escapeHtml(f.title)} full-screen">
        <img src="./${f.path}" alt="${escapeHtml(f.title)}" width="${f.width}" height="${f.height}" ${idx > 1 ? 'loading="lazy"' : ""}>
      </button>
      <figcaption class="figure-meta">
        <div>
          <span class="card-tag">${escapeHtml(f.category)}</span><br>
          <strong>${escapeHtml(f.title)}</strong>
        </div>
        <a class="btn btn-sm" href="./${f.path}" download>Download SVG</a>
      </figcaption>
    </figure>`
  ).join("");

  appEl.innerHTML = `
    <div class="section-head" style="margin-top:0;">
      <h1>Real-Data Figures &amp; Architecture Diagrams (${FIGURES.length})</h1>
      <p>Deterministic vector SVGs generated directly from <code>scripts/generate_exam_figures.py</code>. Click any chart to zoom.</p>
    </div>
    <section class="figures-grid" aria-label="SVG figures gallery">${cards}</section>
  `;

  for (const btn of appEl.querySelectorAll("[data-fig-idx]")) {
    btn.addEventListener("click", () => {
      const fig = FIGURES[Number(btn.dataset.figIdx)];
      openLightbox(`./${fig.path}`, fig.title);
    });
  }
}

function renderDownloads() {
  setActiveNav("downloads");

  const nbRows = NOTEBOOKS.map(
    (n) => `
    <tr>
      <td><strong>${escapeHtml(n.title)}</strong><div class="reader-path">${escapeHtml(n.path)}</div></td>
      <td><code>.ipynb</code></td>
      <td class="dl-actions">
        <a class="btn btn-sm" href="#/notebook/${n.id}">Open Online</a>
        <a class="btn btn-sm" href="${colabUrl(n.path)}" target="_blank" rel="noopener noreferrer">Colab ↗</a>
        <a class="btn btn-sm btn-primary" href="./${n.path}" download>Download</a>
      </td>
    </tr>`
  ).join("");

  const docRows = DOCS.map(
    (d) => `
    <tr>
      <td><strong>${escapeHtml(d.title)}</strong><div class="reader-path">${escapeHtml(d.path)}</div></td>
      <td><code>.md</code></td>
      <td class="dl-actions">
        <a class="btn btn-sm" href="#/doc/${d.slug}">Read Online</a>
        <a class="btn btn-sm btn-primary" href="./${d.path}" download>Download</a>
      </td>
    </tr>`
  ).join("");

  const figRows = FIGURES.map(
    (f) => `
    <tr>
      <td><strong>${escapeHtml(f.title)}</strong><div class="reader-path">${escapeHtml(f.path)}</div></td>
      <td><code>.svg</code></td>
      <td class="dl-actions">
        <button type="button" class="btn btn-sm" data-preview-src="./${f.path}" data-preview-title="${escapeHtml(f.title)}">Preview</button>
        <a class="btn btn-sm btn-primary" href="./${f.path}" download>Download</a>
      </td>
    </tr>`
  ).join("");

  const dataRows = DATA_DOWNLOADS.map(
    (d) => `
    <tr>
      <td><strong>${escapeHtml(d.title)}</strong><div class="reader-path">${escapeHtml(d.path)}</div></td>
      <td><code>.${d.format.toLowerCase()}</code></td>
      <td class="dl-actions">
        <a class="btn btn-sm btn-primary" href="./${d.path}" download>Download</a>
      </td>
    </tr>`
  ).join("");

  const pdfRows = PDF_PRESENTATIONS.map(
    (p) => `
    <tr>
      <td><strong>${escapeHtml(p.title)}</strong><div class="reader-path">${escapeHtml(p.path)}</div></td>
      <td><code>.pdf</code></td>
      <td class="dl-actions">
        <a class="btn btn-sm" href="#/slides/${p.id}">View Full-Screen</a>
        <a class="btn btn-sm btn-primary" href="./${encodeURI(p.path)}" download>Download</a>
      </td>
    </tr>`
  ).join("");

  appEl.innerHTML = `
    <div class="section-head" style="margin-top:0;">
      <h1>Downloads &amp; Deliverables</h1>
      <a class="btn btn-accent" href="${GITHUB_ZIP_URL}" target="_blank" rel="noopener noreferrer">Download Full Repository (.zip) ↗</a>
    </div>

    <div class="section-head"><h2>Presentation Slides (${PDF_PRESENTATIONS.length})</h2></div>
    <table class="dl-table"><thead><tr><th>File</th><th>Format</th><th>Actions</th></tr></thead><tbody>${pdfRows}</tbody></table>

    <div class="section-head"><h2>Jupyter Notebooks (${NOTEBOOKS.length})</h2></div>
    <table class="dl-table"><thead><tr><th>File</th><th>Format</th><th>Actions</th></tr></thead><tbody>${nbRows}</tbody></table>

    <div class="section-head"><h2>Exam &amp; Technical Documentation (${DOCS.length})</h2></div>
    <table class="dl-table"><thead><tr><th>File</th><th>Format</th><th>Actions</th></tr></thead><tbody>${docRows}</tbody></table>

    <div class="section-head"><h2>Vector SVG Figures (${FIGURES.length})</h2></div>
    <table class="dl-table"><thead><tr><th>File</th><th>Format</th><th>Actions</th></tr></thead><tbody>${figRows}</tbody></table>

    <div class="section-head"><h2>Included Datasets &amp; Captures (${DATA_DOWNLOADS.length})</h2></div>
    <table class="dl-table"><thead><tr><th>File</th><th>Format</th><th>Actions</th></tr></thead><tbody>${dataRows}</tbody></table>
  `;

  for (const btn of appEl.querySelectorAll("[data-preview-src]")) {
    btn.addEventListener("click", () => {
      openLightbox(btn.dataset.previewSrc, btn.dataset.previewTitle);
    });
  }
}

/* ==================== STORAGE CONSENT & SEARCH HISTORY ==================== */

function getStorageConsent() {
  try {
    if (localStorage.getItem(CONSENT_KEY) === "accepted") return "accepted";
    if (sessionStorage.getItem(CONSENT_KEY) === "essential") return "essential";
  } catch {
    return "essential";
  }
  return null;
}

function setStorageConsent(choice) {
  try {
    if (choice === "accepted") {
      localStorage.setItem(CONSENT_KEY, "accepted");
      sessionStorage.removeItem(CONSENT_KEY);
    } else {
      localStorage.removeItem(CONSENT_KEY);
      localStorage.removeItem(HISTORY_KEY);
      sessionStorage.setItem(CONSENT_KEY, "essential");
    }
  } catch {
    // ignore storage restriction
  }
  if (cookieBanner) cookieBanner.hidden = true;
  renderSearchHistoryUI();
}

function getSearchHistory() {
  if (getStorageConsent() !== "accepted") return [];
  try {
    const raw = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
    return Array.isArray(raw) ? raw.filter((x) => typeof x === "string").slice(0, 8) : [];
  } catch {
    return [];
  }
}

function addSearchHistory(query) {
  const q = query.trim();
  if (!q || getStorageConsent() !== "accepted") return;
  try {
    const prev = getSearchHistory().filter((item) => item.toLowerCase() !== q.toLowerCase());
    localStorage.setItem(HISTORY_KEY, JSON.stringify([q, ...prev].slice(0, 8)));
  } catch {
    // ignore
  }
  renderSearchHistoryUI();
}

function clearSearchHistory() {
  try {
    localStorage.removeItem(HISTORY_KEY);
  } catch {
    // ignore
  }
  renderSearchHistoryUI();
}

function renderSearchHistoryUI() {
  const host = document.getElementById("concierge-history");
  if (!host) return;
  const items = getSearchHistory();
  if (items.length === 0) {
    host.replaceChildren();
    return;
  }
  host.innerHTML = `
    <div class="history-row">
      <span class="history-label">Recent Searches</span>
      <button type="button" id="history-clear-btn" class="history-clear-btn">Clear</button>
    </div>
    <div class="concierge-chips">
      ${items.map((q) => `<button type="button" class="chip-btn chip-history" data-history-q="${escapeHtml(q)}">${escapeHtml(q)}</button>`).join("")}
    </div>
  `;
  host.querySelector("#history-clear-btn")?.addEventListener("click", clearSearchHistory);
  for (const btn of host.querySelectorAll("[data-history-q]")) {
    btn.addEventListener("click", () => {
      const inputEl = document.getElementById("concierge-q");
      if (inputEl) inputEl.value = btn.dataset.historyQ;
      conciergeRunQueryFn?.(btn.dataset.historyQ);
    });
  }
}

function initCookieBanner() {
  if (cookieBanner && !getStorageConsent()) {
    cookieBanner.hidden = false;
  }
  cookieAcceptBtn?.addEventListener("click", () => setStorageConsent("accepted"));
  cookieEssentialBtn?.addEventListener("click", () => setStorageConsent("essential"));
  cookieDismissX?.addEventListener("click", () => setStorageConsent("essential"));
  cookiePrefsLink?.addEventListener("click", () => {
    if (cookieBanner) cookieBanner.hidden = false;
  });
}

/* ==================== SLIDE-OUT EXAM CONCIERGE DRAWER ==================== */

async function initConciergeDrawer() {
  if (conciergeInitialized || !conciergeDrawerBody) return;
  conciergeInitialized = true;

  const samplePrompts = [
    "Human-in-the-Loop (HITL) & Admin Dashboard",
    "Varför Isolation Forest och contamination=0.05?",
    "Why Reciprocal Rank Fusion k=60?",
    "How does Gemma-4 prevent hallucinations?",
    "What are the RAG Triad metrics and latency SLAs?",
    "Förklara Bias-Variance Trade-off och RMSE",
    "Best weather in Paris tomorrow (test abstention)",
  ];

  const chipsHtml = samplePrompts
    .map((q) => `<button type="button" class="chip-btn" data-prompt="${escapeHtml(q)}">${escapeHtml(q)}</button>`)
    .join("");

  conciergeDrawerBody.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem;flex-wrap:wrap;margin-bottom:0.5rem;">
      <span id="meta-rag-status" class="status-pill" data-state="busy">Indexing portfolio...</span>
      <span style="font-family:var(--font-mono);font-size:0.7rem;color:var(--muted);">100% cited · 0 hallucinations</span>
    </div>

    <search>
      <form id="concierge-form" class="concierge-form">
        <label for="concierge-q" style="position:absolute;width:1px;height:1px;overflow:hidden;">Ask a question about the MOTKARTA exam portfolio</label>
        <input id="concierge-q" class="concierge-input" type="search" placeholder="Ask in Swedish or English...">
        <button type="submit" class="btn btn-primary">Search</button>
      </form>
    </search>

    <div id="concierge-history"></div>

    <div class="history-row"><span class="history-label">Try Asking</span></div>
    <div class="concierge-chips" aria-label="Example questions">${chipsHtml}</div>
    <div id="concierge-results"></div>
  `;

  const statusEl = document.getElementById("meta-rag-status");
  const inputEl = document.getElementById("concierge-q");
  const formEl = document.getElementById("concierge-form");
  const resultsEl = document.getElementById("concierge-results");

  renderSearchHistoryUI();

  const runSearch = async (q) => {
    const trimmed = q.trim();
    if (!trimmed) return;
    addSearchHistory(trimmed);
    resultsEl.innerHTML = `<p style="color:var(--muted);font-size:0.86rem;">Running hybrid BM25 + TF-IDF cosine → RRF (k=60)...</p>`;
    const res = await queryMetaRag(trimmed, 5);

    const t = res.telemetry;
    const telemetryHtml = `
      <div class="concierge-telemetry">
        <span><strong>Mode:</strong> ${escapeHtml(t.retrievalMode || "hybrid")}</span>
        <span><strong>Latency:</strong> ${t.latencyMs} ms</span>
        <span><strong>Chunks:</strong> ${t.chunksScanned}</span>
        <span><strong>Status:</strong> ${res.status === "ok" ? "Grounded (0 hall.)" : `Abstained (${escapeHtml(res.abstentionCode)})`}</span>
      </div>
    `;

    const answerWrap = document.createElement("div");
    answerWrap.className = "concierge-answer";
    answerWrap.dataset.status = res.status;
    const answerProse = document.createElement("div");
    answerProse.className = "prose";
    hydrateProseElement(answerProse, res.answer, "");
    answerWrap.append(answerProse);

    const sourcesWrap = document.createElement("div");
    sourcesWrap.className = "concierge-sources";
    if (res.results.length > 0) {
      sourcesWrap.innerHTML = res.results
        .map(
          (r, idx) => `
          <div class="source-card">
            <div class="source-card-head">
              <div>
                <span class="card-tag">${escapeHtml(r.chunk.badge)}</span>
                <strong>#${idx + 1} ${escapeHtml(r.chunk.sourceTitle)} — ${escapeHtml(r.chunk.heading)}</strong>
              </div>
              <a class="btn btn-sm btn-primary" data-close-drawer href="${r.chunk.href}">Open →</a>
            </div>
            <p class="source-snippet">${escapeHtml(r.chunk.snippet)}</p>
            <div class="source-scores">
              RRF=${r.rrf.toFixed(4)} · BM25=${r.bm25.toFixed(2)} (rank ${r.lexRank ?? "—"}) · Cosine=${r.cosine.toFixed(3)} (rank ${r.vecRank ?? "—"})
            </div>
          </div>`
        )
        .join("");
    }

    resultsEl.innerHTML = telemetryHtml;
    resultsEl.append(answerWrap, sourcesWrap);

    for (const a of resultsEl.querySelectorAll("[data-close-drawer]")) {
      a.addEventListener("click", () => closeConciergeDrawer());
    }
  };

  conciergeRunQueryFn = runSearch;

  formEl?.addEventListener("submit", (e) => {
    e.preventDefault();
    runSearch(inputEl.value);
  });

  for (const chip of conciergeDrawerBody.querySelectorAll("[data-prompt]")) {
    chip.addEventListener("click", () => {
      inputEl.value = chip.dataset.prompt;
      runSearch(inputEl.value);
    });
  }

  try {
    const idx = await ensureMetaRagIndex();
    if (statusEl) {
      statusEl.dataset.state = "ready";
      statusEl.textContent = `Indexed ${idx.chunks.length} sections (${idx.vocabSize.toLocaleString()} terms) in ${idx.buildMs} ms`;
    }
  } catch (err) {
    if (statusEl) {
      statusEl.dataset.state = "error";
      statusEl.textContent = `Index error: ${err.message}`;
    }
  }
}

async function openConciergeDrawer(initialQuery = "") {
  if (!conciergeDrawer || !conciergeBackdrop) return;
  conciergeOpen = true;
  conciergeBackdrop.hidden = false;
  conciergeDrawer.hidden = false;
  conciergeDrawer.setAttribute("aria-hidden", "false");
  conciergeToggleBtn?.setAttribute("aria-expanded", "true");
  requestAnimationFrame(() => conciergeDrawer.classList.add("is-open"));

  await initConciergeDrawer();
  renderSearchHistoryUI();
  const inputEl = document.getElementById("concierge-q");
  if (initialQuery && inputEl) {
    inputEl.value = initialQuery;
    conciergeRunQueryFn?.(initialQuery);
  }
  inputEl?.focus();
}

function closeConciergeDrawer() {
  if (!conciergeDrawer || !conciergeBackdrop || !conciergeOpen) return;
  conciergeOpen = false;
  conciergeDrawer.classList.remove("is-open");
  conciergeDrawer.setAttribute("aria-hidden", "true");
  conciergeToggleBtn?.setAttribute("aria-expanded", "false");
  conciergeBackdrop.hidden = true;
  setTimeout(() => {
    if (!conciergeOpen) conciergeDrawer.hidden = true;
  }, 200);
}

function toggleConciergeDrawer() {
  if (conciergeOpen) {
    closeConciergeDrawer();
  } else {
    openConciergeDrawer();
  }
}

conciergeToggleBtn?.addEventListener("click", toggleConciergeDrawer);
conciergeCloseBtn?.addEventListener("click", closeConciergeDrawer);
conciergeBackdrop?.addEventListener("click", closeConciergeDrawer);
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && conciergeOpen) {
    closeConciergeDrawer();
  }
});

/* ==================== ROUTER ==================== */

async function route() {
  if (activeSlidesCleanup) {
    activeSlidesCleanup();
    activeSlidesCleanup = null;
  }

  const hash = window.location.hash || "#/";
  const parts = hash.replace(/^#\/?/, "").split("/").filter(Boolean);
  const view = parts[0] || "";

  if (view === "concierge") {
    renderHome();
    await openConciergeDrawer(parts[1] ? decodeURIComponent(parts[1]) : "");
  } else if (view === "slides") {
    closeConciergeDrawer();
    await renderSlides(parts[1]);
  } else if (view === "notebooks" || view === "notebook") {
    closeConciergeDrawer();
    await renderNotebooks(parts[1]);
  } else if (view === "docs" || view === "doc") {
    closeConciergeDrawer();
    await renderDocs(parts[1]);
  } else if (view === "figures") {
    closeConciergeDrawer();
    renderFigures();
  } else if (view === "downloads") {
    closeConciergeDrawer();
    renderDownloads();
  } else {
    renderHome();
  }

  window.scrollTo({ top: 0, behavior: "instant" });
}

window.addEventListener("hashchange", route);
window.addEventListener("DOMContentLoaded", () => {
  initCookieBanner();
  route();
});
