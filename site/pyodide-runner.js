import { DATA_FILES_FOR_PYODIDE } from "./manifest.js";

const PYODIDE_INDEX = "https://cdn.jsdelivr.net/pyodide/v0.27.5/full/";
const PYODIDE_MODULE = `${PYODIDE_INDEX}pyodide.mjs`;

let pyodidePromise = null;
let pyodideInstance = null;
let currentNotebookId = null;

export function isPyodideLoaded() {
  return pyodideInstance !== null;
}

export async function ensurePyodide(onStatus = () => {}) {
  if (pyodideInstance) return pyodideInstance;
  if (pyodidePromise) return pyodidePromise;

  pyodidePromise = (async () => {
    onStatus("busy", "Loading Pyodide WebAssembly runtime...");
    const { loadPyodide } = await import(PYODIDE_MODULE);
    const pyodide = await loadPyodide({ indexURL: PYODIDE_INDEX });

    onStatus("busy", "Loading numpy, pandas & scikit-learn...");
    await pyodide.loadPackage(["numpy", "pandas", "scikit-learn"]);

    onStatus("busy", "Mounting Stockholm datasets into virtual FS...");
    pyodide.FS.mkdirTree("data");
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
    onStatus("error", `Pyodide failed: ${err.message}`);
    throw err;
  });

  return pyodidePromise;
}

export async function resetNotebookNamespace(notebookId, onStatus = () => {}) {
  const pyodide = await ensurePyodide(onStatus);
  if (currentNotebookId !== notebookId) {
    await pyodide.runPythonAsync(`
_nb_ns = {"__name__": "__main__"}
`);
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
