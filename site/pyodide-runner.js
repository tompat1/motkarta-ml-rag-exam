import { DATA_FILES_FOR_PYODIDE } from "./manifest.js";

const PYODIDE_INDEX = "https://cdn.jsdelivr.net/pyodide/v0.27.5/full/";
const PYODIDE_SCRIPT = `${PYODIDE_INDEX}pyodide.js`;

let pyodidePromise = null;
let pyodideInstance = null;
let currentNotebookId = null;

export function isPyodideLoaded() {
  return pyodideInstance !== null;
}

function loadPyodideScript() {
  if (typeof window.loadPyodide === "function") {
    return Promise.resolve();
  }
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${PYODIDE_SCRIPT}"]`);
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error("Failed to load pyodide.js from jsDelivr")), { once: true });
      return;
    }
    const script = document.createElement("script");
    script.src = PYODIDE_SCRIPT;
    script.crossOrigin = "anonymous";
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load pyodide.js from jsDelivr"));
    document.head.appendChild(script);
  });
}

export async function ensurePyodide(onStatus = () => {}) {
  if (pyodideInstance) return pyodideInstance;
  if (pyodidePromise) return pyodidePromise;

  pyodidePromise = (async () => {
    onStatus("busy", "Loading Pyodide WebAssembly runtime...");
    await loadPyodideScript();

    if (typeof window.loadPyodide !== "function") {
      throw new Error("window.loadPyodide is unavailable after script load");
    }

    const pyodide = await window.loadPyodide({ indexURL: PYODIDE_INDEX });

    onStatus("busy", "Loading numpy, pandas & scikit-learn (~15s first time)...");
    await pyodide.loadPackage(["numpy", "pandas", "scikit-learn"]);

    onStatus("busy", "Mounting Stockholm datasets into virtual FS...");
    try {
      pyodide.FS.mkdirTree("data");
    } catch {
      // directory already exists
    }
    await Promise.all(
      DATA_FILES_FOR_PYODIDE.map(async (relPath) => {
        const res = await fetch(`./${relPath}`);
        if (!res.ok) return;
        const buf = new Uint8Array(await res.arrayBuffer());
        pyodide.FS.writeFile(relPath, buf);
      })
    );

    pyodideInstance = pyodide;
    onStatus("ready", "Python 3.12 (Pyodide) ready · data/ mounted");
    return pyodide;
  })().catch((err) => {
    pyodidePromise = null;
    const msg = err instanceof Error ? err.message : String(err || "Unknown error");
    onStatus("error", `Pyodide failed: ${msg}`);
    throw new Error(msg);
  });

  return pyodidePromise;
}

export async function resetNotebookNamespace(notebookId, onStatus = () => {}) {
  const pyodide = await ensurePyodide(onStatus);
  if (currentNotebookId !== notebookId) {
    await pyodide.runPythonAsync(`_nb_ns = {"__name__": "__main__"}`);
    currentNotebookId = notebookId;
  }
  return pyodide;
}

export async function runPythonCell(notebookId, code, onStatus = () => {}) {
  if (code.includes('subprocess.run(["node"') || code.includes("subprocess.run(['node'")) {
    return {
      skippedNode: true,
      stdout: "",
      stderr: "",
    };
  }

  const pyodide = await resetNotebookNamespace(notebookId, onStatus);
  pyodide.globals.set("_cell_code", code);

  const resultJson = await pyodide.runPythonAsync(`
import contextlib, io, json, traceback

_stdout = io.StringIO()
_stderr = io.StringIO()
_ok = True
with contextlib.redirect_stdout(_stdout), contextlib.redirect_stderr(_stderr):
    try:
        exec(compile(_cell_code, "<browser-cell>", "exec"), _nb_ns, _nb_ns)
    except Exception:
        _ok = False
        traceback.print_exc(file=_stderr)

json.dumps({"ok": _ok, "stdout": _stdout.getvalue(), "stderr": _stderr.getvalue()})
`);
  return JSON.parse(resultJson);
}
