// Runs Python inside the student's browser (Pyodide / WebAssembly) in a Web Worker,
// so it needs no server and an endless loop can simply be stopped.
const CDN = "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/";

const WORKER_SRC = `
importScripts("${CDN}pyodide.js");
let py = null;
self.onmessage = async (e) => {
  const { code, fnName, tests } = e.data;
  try {
    if (!py) { py = await loadPyodide({ indexURL: "${CDN}" }); self.postMessage({ ready: true }); }
    const out = [];
    for (const t of tests) {
      try {
        py.globals.set("__code", code); py.globals.set("__args", t.args); py.globals.set("__fn", fnName);
        const got = py.runPython("import json\\n__ns = {}\\nexec(__code, __ns)\\njson.dumps(__ns[__fn](*json.loads(__args)))");
        out.push({ ok: true, got });
      } catch (err) {
        const lines = String(err.message || err).split("\\n").filter(Boolean);
        out.push({ ok: false, error: lines[lines.length - 1] });
      }
    }
    self.postMessage({ out });
  } catch (err) { self.postMessage({ fatal: String(err.message || err) }); }
};`;

let worker = null;
const stop = () => { if (worker) { worker.terminate(); worker = null; } };

export function runPython({ code, fnName, tests, onStatus }) {
  return new Promise((resolve, reject) => {
    if (!worker) worker = new Worker(URL.createObjectURL(new Blob([WORKER_SRC], { type: "text/javascript" })));
    const w = worker;
    let timer = null;
    const startTimer = () => { timer = setTimeout(() => { stop(); reject(new Error("Time limit exceeded (possible infinite loop)")); }, 8000); };
    // first run downloads Python (about 10 MB, once); give it up to 60 s
    const loadTimer = setTimeout(() => { stop(); reject(new Error("Python could not be loaded. Check your internet connection.")); }, 60000);
    w.onmessage = (e) => {
      if (e.data.ready) { clearTimeout(loadTimer); onStatus?.("running"); startTimer(); return; }
      clearTimeout(loadTimer); clearTimeout(timer);
      if (e.data.fatal) { stop(); reject(new Error(e.data.fatal)); } else resolve(e.data.out);
    };
    w.onerror = (e) => { clearTimeout(loadTimer); clearTimeout(timer); stop(); reject(new Error(e.message || "Python crashed")); };
    onStatus?.("loading");
    // when Python is already loaded there is no "ready" message, so start the run timer right away
    if (w.__loaded) startTimer();
    w.__loaded = true;
    w.postMessage({ code, fnName, tests });
  });
}

// starter code for Python, made from the JavaScript starter  ->  def name(a, b):
export function pythonStarter(problem) {
  const m = /function\s+(\w+)\s*\(([^)]*)\)/.exec(problem.starterCode || "");
  const name = problem.fnName || m?.[1] || "solve";
  const params = m ? m[2] : "";
  return `def ${name}(${params}):\n    # your code here\n    pass\n`;
}
