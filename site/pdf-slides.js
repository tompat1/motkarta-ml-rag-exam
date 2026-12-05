const PDFJS_BASE = "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/";
const PDFJS_SCRIPT = `${PDFJS_BASE}pdf.min.js`;
const PDFJS_WORKER = `${PDFJS_BASE}pdf.worker.min.js`;

let pdfjsPromise = null;

function loadPdfJs() {
  if (window.pdfjsLib) {
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
    return Promise.resolve(window.pdfjsLib);
  }
  if (pdfjsPromise) return pdfjsPromise;

  pdfjsPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = PDFJS_SCRIPT;
    script.crossOrigin = "anonymous";
    script.onload = () => {
      if (!window.pdfjsLib) {
        reject(new Error("pdfjsLib did not initialize"));
        return;
      }
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
      resolve(window.pdfjsLib);
    };
    script.onerror = () => reject(new Error("Failed to load PDF.js"));
    document.head.appendChild(script);
  });
  return pdfjsPromise;
}

export async function mountPdfSlides({
  url,
  shellEl,
  stageEl,
  canvasEl,
  statusEl,
  prevBtns,
  nextBtns,
  dotsEl,
  fullscreenBtn,
}) {
  let pdfDoc = null;
  let currentPage = 1;
  let renderTask = null;
  let destroyed = false;

  const updateControls = () => {
    if (!pdfDoc) return;
    const total = pdfDoc.numPages;
    if (statusEl) {
      statusEl.textContent = `Slide ${currentPage} / ${total}`;
    }
    for (const btn of prevBtns) btn.disabled = currentPage <= 1;
    for (const btn of nextBtns) btn.disabled = currentPage >= total;
    if (dotsEl) {
      for (const dot of dotsEl.querySelectorAll("button[data-page]")) {
        const isCurrent = Number(dot.dataset.page) === currentPage;
        dot.setAttribute("aria-current", isCurrent ? "true" : "false");
      }
    }
  };

  const renderPage = async (pageNum) => {
    if (!pdfDoc || destroyed) return;
    currentPage = Math.max(1, Math.min(pageNum, pdfDoc.numPages));
    updateControls();

    const rect = stageEl.getBoundingClientRect();
    const horizPad = rect.width <= 720 ? 16 : 112;
    const availW = Math.max(200, rect.width - horizPad);
    const availH = Math.max(180, rect.height - 24);

    const page = await pdfDoc.getPage(currentPage);
    if (destroyed) return;

    const baseVp = page.getViewport({ scale: 1 });
    const fitScale = Math.min(availW / baseVp.width, availH / baseVp.height);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const renderVp = page.getViewport({ scale: fitScale * dpr });

    if (renderTask) {
      try {
        renderTask.cancel();
      } catch {
        // ignore cancel race
      }
    }

    canvasEl.width = Math.floor(renderVp.width);
    canvasEl.height = Math.floor(renderVp.height);
    canvasEl.style.width = `${Math.floor(baseVp.width * fitScale)}px`;
    canvasEl.style.height = `${Math.floor(baseVp.height * fitScale)}px`;

    const ctx = canvasEl.getContext("2d", { alpha: false });
    renderTask = page.render({ canvasContext: ctx, viewport: renderVp });
    try {
      await renderTask.promise;
    } catch (err) {
      if (err?.name !== "RenderingCancelledException") {
        throw err;
      }
    }
  };

  const goPrev = () => {
    if (pdfDoc && currentPage > 1) renderPage(currentPage - 1);
  };
  const goNext = () => {
    if (pdfDoc && currentPage < pdfDoc.numPages) renderPage(currentPage + 1);
  };

  const isFs = () => Boolean(document.fullscreenElement || document.webkitFullscreenElement);
  const updateFsLabel = () => {
    if (!fullscreenBtn) return;
    fullscreenBtn.textContent = isFs() ? "Exit Fullscreen" : "⛶ Fullscreen";
  };

  const toggleFullscreen = async () => {
    try {
      if (isFs()) {
        if (document.exitFullscreen) await document.exitFullscreen();
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      } else {
        if (shellEl.requestFullscreen) await shellEl.requestFullscreen();
        else if (shellEl.webkitRequestFullscreen) shellEl.webkitRequestFullscreen();
      }
    } catch {
      // Safari/iframe fallback: shell is already fixed inset:0 full viewport
    }
  };

  const onKeyDown = (e) => {
    if (destroyed) return;
    if (e.key === "ArrowRight" || e.key === "PageDown" || e.key === " ") {
      e.preventDefault();
      goNext();
    } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
      e.preventDefault();
      goPrev();
    } else if (e.key === "Home" && pdfDoc) {
      e.preventDefault();
      renderPage(1);
    } else if (e.key === "End" && pdfDoc) {
      e.preventDefault();
      renderPage(pdfDoc.numPages);
    } else if (e.key.toLowerCase() === "f") {
      e.preventDefault();
      toggleFullscreen();
    } else if (e.key === "Escape" && !isFs()) {
      window.location.hash = "#/";
    }
  };

  const onResize = () => {
    if (pdfDoc && !destroyed) renderPage(currentPage);
  };
  const onFsChange = () => {
    updateFsLabel();
    setTimeout(onResize, 60);
  };

  for (const btn of prevBtns) btn.addEventListener("click", goPrev);
  for (const btn of nextBtns) btn.addEventListener("click", goNext);
  fullscreenBtn?.addEventListener("click", toggleFullscreen);
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("resize", onResize);
  document.addEventListener("fullscreenchange", onFsChange);
  document.addEventListener("webkitfullscreenchange", onFsChange);

  const ro = new ResizeObserver(() => onResize());
  ro.observe(stageEl);

  try {
    if (statusEl) statusEl.textContent = "Loading slides...";
    const pdfjsLib = await loadPdfJs();
    if (destroyed) return cleanup;
    pdfDoc = await pdfjsLib.getDocument(url).promise;
    if (destroyed) return cleanup;

    if (dotsEl) {
      dotsEl.replaceChildren();
      for (let i = 1; i <= pdfDoc.numPages; i++) {
        const dot = document.createElement("button");
        dot.type = "button";
        dot.className = "slide-dot";
        dot.dataset.page = String(i);
        dot.textContent = String(i);
        dot.setAttribute("aria-label", `Go to slide ${i}`);
        dot.addEventListener("click", () => renderPage(i));
        dotsEl.append(dot);
      }
    }

    await renderPage(1);
  } catch (err) {
    if (!destroyed) {
      // Fallback to native PDF iframe if PDF.js fails
      stageEl.innerHTML = `<iframe class="slides-frame" src="${url}#view=Fit" title="PDF Slides"></iframe>`;
      if (statusEl) statusEl.textContent = "Native PDF view";
    }
  }

  function cleanup() {
    destroyed = true;
    ro.disconnect();
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("resize", onResize);
    document.removeEventListener("fullscreenchange", onFsChange);
    document.removeEventListener("webkitfullscreenchange", onFsChange);
  }

  return cleanup;
}
