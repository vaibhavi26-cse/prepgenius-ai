import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { X, Play, CheckCircle2, XCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { BookOpen, Video } from "lucide-react";
import { runProblemCode, getProblemTests, submitCodeResult, getReviseSuggestions } from "../../services/api";
import { runPython, pythonStarter } from "./pythonRunner";
import "../../styles/CodeRunner.css";

// In-app coding window: write JavaScript, run it against test cases judged on the server.
export default function CodeRunner({ problem, onClose, onSolved, onNext }) {
  const navigate = useNavigate();
  const [lang, setLang] = useState(() => { try { return localStorage.getItem("pg-lang") || "javascript"; } catch { return "javascript"; } });
  const starterFor = (l) => (l === "python" ? pythonStarter(problem) : problem.starterCode || "");
  const storeKey = `pg-code-${problem._id}-${lang}`;
  const [code, setCode] = useState(() => { try { return localStorage.getItem(storeKey) || starterFor(lang); } catch { return starterFor(lang); } });
  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState("");
  const [res, setRes] = useState(null);
  const [error, setError] = useState("");
  const [revise, setRevise] = useState(null);

  useEffect(() => { try { localStorage.setItem(storeKey, code); } catch { /* ignore */ } }, [code, storeKey]);
  const switchLang = (l) => {
    if (l === lang) return;
    try { localStorage.setItem("pg-lang", l); setCode(localStorage.getItem(`pg-code-${problem._id}-${l}`) || starterFor(l)); } catch { setCode(starterFor(l)); }
    setLang(l); setRes(null); setError("");
  };
  // keep the page behind from scrolling while the window is open
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, []);
  useEffect(() => {
    const esc = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);

  const loadRevise = async () => {
    try { setRevise((await getReviseSuggestions(problem._id)).data); } catch { setRevise({ resources: [] }); }
  };

  const run = async () => {
    setRunning(true); setError(""); setRes(null); setStatus("");
    try {
      let data;
      if (lang === "python") {
        const t = (await getProblemTests(problem._id)).data;
        const out = await runPython({ code, fnName: t.fnName, tests: t.tests, onStatus: setStatus });
        const results = t.tests.map((tc, i) => {
          const shown = i < 2, o = out[i] || {};
          if (!o.ok) return { n: i + 1, passed: false, error: o.error, ...(shown ? { args: tc.args, expected: tc.expected } : {}) };
          let got = "", ok = false;
          try { got = JSON.stringify(JSON.parse(o.got)); ok = got === JSON.stringify(JSON.parse(tc.expected)); } catch { got = String(o.got); }
          return { n: i + 1, passed: ok, ...(shown || ok ? { args: tc.args, expected: tc.expected, got } : {}) };
        });
        const passed = results.filter((r) => r.passed).length;
        const saved = (await submitCodeResult({ contentId: problem._id, language: "python", passed, total: results.length })).data;
        data = { passed, total: results.length, allPassed: passed === results.length, newlySolved: saved.newlySolved, results };
      } else {
        data = (await runProblemCode(problem._id, code)).data;
      }
      setRes(data);
      if (data.allPassed) onSolved?.(problem);
      else loadRevise();
    } catch (e) { setError(e.response?.data?.message || e.message || "Could not run the code."); }
    setRunning(false); setStatus("");
  };

  const onKey = (e) => {
    if (e.key === "Tab") {
      e.preventDefault();
      const t = e.target, s = t.selectionStart;
      const pad = lang === "python" ? "    " : "  ";
      setCode(code.slice(0, s) + pad + code.slice(t.selectionEnd));
      requestAnimationFrame(() => { t.selectionStart = t.selectionEnd = s + pad.length; });
    } else if ((e.ctrlKey || e.metaKey) && e.key === "Enter") run();
  };

  return createPortal(
    <div className="cr-overlay" onClick={onClose}>
      <div className="cr-modal" onClick={(e) => e.stopPropagation()}>
        <header className="cr-head">
          <div>
            <h2>{problem.title}</h2>
            <span className={`cr-diff cr-diff--${problem.difficulty?.toLowerCase()}`}>{problem.difficulty}</span>
            {problem.module && <span className="cr-mod">{problem.module}</span>}
          </div>
          <button className="cr-x" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </header>

        <div className="cr-body">
          <section className="cr-left">
            <h4>Problem</h4>
            <p>{problem.body}</p>
            <p className="cr-fn">Write a function named <code>{problem.fnName}</code> and return the answer. Input values are given as a list of arguments.</p>
            {problem.examples?.length > 0 && (<>
              <h4>Examples</h4>
              {problem.examples.map((e, i) => (
                <div key={i} className="cr-ex"><div><b>Input:</b> <code>{e.args}</code></div><div><b>Output:</b> <code>{e.expected}</code></div></div>
              ))}
              <p className="cr-small">Input is the list of arguments. Your code is also checked on {Math.max(0, problem.testCount - problem.examples.length)} hidden test{problem.testCount - problem.examples.length === 1 ? "" : "s"}.</p>
            </>)}
          </section>

          <section className="cr-right">
            <div className="cr-bar">
              <div className="cr-langs">
                {[["javascript", "JavaScript"], ["python", "Python"]].map(([k, n]) => (
                  <button key={k} className={lang === k ? "on" : ""} onClick={() => switchLang(k)}>{n}</button>
                ))}
              </div>
              <small>Ctrl + Enter to run</small>
            </div>
            <textarea className="cr-editor" spellCheck={false} value={code} onChange={(e) => setCode(e.target.value)} onKeyDown={onKey} />
            <div className="cr-actions">
              <button className="cr-ghost" onClick={() => setCode(starterFor(lang))}>Reset</button>
              <button className="cr-run" disabled={running} onClick={run}><Play size={15} /> {running ? (status === "loading" ? "Loading Python…" : "Running…") : "Run and submit"}</button>
            </div>

            {lang === "python" && running && status === "loading" && <p className="cr-small">First run only: Python is being loaded into your browser (about 10 MB).</p>}
            {error && <p className="cr-error">{error}</p>}
            {res && (
              <div className="cr-results">
                <div className={`cr-summary ${res.allPassed ? "ok" : "bad"}`}>
                  {res.allPassed ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
                  {res.allPassed ? (res.newlySolved ? "All tests passed. Marked as solved!" : "All tests passed.") : `${res.passed} of ${res.total} tests passed`}
                </div>
                {res.results.map((r) => (
                  <div key={r.n} className={`cr-case ${r.passed ? "ok" : "bad"}`}>
                    <b>Test {r.n}: {r.passed ? "Passed" : "Failed"}</b>
                    {r.args && <div>Input: <code>{r.args}</code></div>}
                    {!r.passed && r.expected && <div>Expected: <code>{r.expected}</code></div>}
                    {!r.passed && r.got !== undefined && <div>Your output: <code>{r.got}</code></div>}
                    {r.error && <div className="cr-err">Error: {r.error}</div>}
                    {!r.args && !r.passed && !r.error && <div className="cr-small">Hidden test: check edge cases.</div>}
                  </div>
                ))}
              </div>
            )}
            {res && onNext && (
              <button className="cr-next" onClick={onNext}>{res.allPassed ? "Next problem →" : "Skip to next problem →"}</button>
            )}
            {res && !res.allPassed && revise?.resources?.length > 0 && (
              <div className="cr-revise">
                <h4>📚 Revise these first</h4>
                <p className="cr-small">These notes and videos match this problem. Read them, then try again! 💡</p>
                {revise.resources.map((r) => (
                  <button key={r.id} className="cr-rev" onClick={() => navigate("/learning", { state: { openCourse: r.subject, contentId: r.id, type: r.type } })}>
                    {r.type === "video" ? <Video size={15} /> : <BookOpen size={15} />}
                    <span><b>{r.title}</b>{r.snippet && <em>{r.snippet.slice(0, 110)}</em>}</span>
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>,
    document.body
  );
}
