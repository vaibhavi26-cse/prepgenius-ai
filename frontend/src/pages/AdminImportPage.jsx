import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import AdminLayout from "../layouts/AdminLayout";
import {
  adminGetCourses,
  adminParseDocument,
  adminParseText,
  adminCommitImport,
} from "../services/api";
import "../styles/adminImport.css";

const TYPE_META = {
  mcq: { label: "MCQ Set", icon: "✅" },
  quiz: { label: "Quiz", icon: "📝" },
  mockTest: { label: "Mock Test", icon: "⏱️" },
  note: { label: "Note", icon: "📄" },
  resource: { label: "Resource", icon: "🔗" },
  interviewQuestion: { label: "Interview Q", icon: "🎤" },
};
const QUESTION_TYPES = ["mcq", "quiz", "mockTest"];

const TEMPLATE = `HOW THIS WORKS
- Write each block below, separate blocks with a line containing only ---
- Lines starting with @ are settings. @type can be: mcq, quiz, mockTest, note, resource, interviewQuestion
- If you leave out @type, the system tries to detect it automatically.

@type: mcq
@title: Arrays MCQ Set
@module: Module 1: Arrays
@difficulty: Easy

Q1. What is the time complexity of accessing an element by index?
A) O(1)
B) O(n)
C) O(log n)
D) O(n^2)
Answer: A

Q2. Which of these is NOT a linear data structure?
A) Stack
B) Queue
C) Tree
D) Array
Answer: C

---
@type: mockTest
@title: DSA Full Mock Test
@module: Module 1: Arrays
@duration: 30
@positive: 1
@negative: 0.33

Q1. Which data structure uses FIFO order?
A) Stack
B) Queue
C) Tree
D) Graph
Answer: B

---
@type: note
@title: Introduction to Arrays
@module: Module 1: Arrays
@subtopic: Array Basics

An array stores elements in contiguous memory locations. Each element is accessed by its index.

---
@type: resource
@module: Module 1: Arrays
https://www.geeksforgeeks.org/array-data-structure/ | Array tutorial
https://www.youtube.com/watch?v=abc123 | Arrays explained (video)

---
@type: interviewQuestion
@module: Module 1: Arrays
Q: What is the difference between an array and a linked list?
A: An array stores elements contiguously with O(1) index access; a linked list stores nodes with pointers and needs O(n) to reach an index.
`;

export default function AdminImportPage() {
  const navigate = useNavigate();
  const fileRef = useRef(null);
  const [courses, setCourses] = useState([]);
  const [subject, setSubject] = useState("");
  const [mode, setMode] = useState("file"); // file | text
  const [file, setFile] = useState(null);
  const [text, setText] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null); // { items, warnings, fileName }
  const [open, setOpen] = useState({});
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(null);

  useEffect(() => {
    adminGetCourses()
      .then((res) => setCourses(res.data.courses || []))
      .catch(() => setError("Couldn't load courses."));
  }, []);

  const downloadTemplate = () => {
    const blob = new Blob([TEMPLATE], { type: "text/plain" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "prepgenius-import-template.txt";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const pickFile = (f) => {
    if (!f) return;
    setFile(f);
    setError("");
  };

  const analyze = async () => {
    setError("");
    setResult(null);
    setDone(null);
    setParsing(true);
    try {
      const res =
        mode === "file" ? await adminParseDocument(file) : await adminParseText(text);
      setResult({
        items: res.data.items,
        warnings: res.data.warnings || [],
        fileName: res.data.fileName || "pasted text",
      });
      setOpen({});
    } catch (err) {
      setError(err.response?.data?.message || "Couldn't read that document.");
    }
    setParsing(false);
  };

  const patch = (idx, changes) =>
    setResult((r) => ({
      ...r,
      items: r.items.map((it, i) => (i === idx ? { ...it, ...changes } : it)),
    }));

  const remove = (idx) =>
    setResult((r) => ({ ...r, items: r.items.filter((_, i) => i !== idx) }));

  const save = async () => {
    setSaving(true);
    setError("");
    try {
      const res = await adminCommitImport(subject, result.items);
      setDone(res.data);
      setResult(null);
      setFile(null);
      setText("");
    } catch (err) {
      setError(err.response?.data?.message || "Import failed.");
    }
    setSaving(false);
  };

  const counts = {};
  result?.items.forEach((it) => (counts[it.type] = (counts[it.type] || 0) + 1));
  const canAnalyze = subject && (mode === "file" ? file : text.trim());
  const courseName = courses.find((c) => c.slug === subject)?.title || subject;

  return (
    <AdminLayout>
      <div className="imp-page">
        <div className="imp-head">
          <div>
            <h1>Import from document</h1>
            <p>
              Upload a Word, PDF or text file. We detect MCQs, quizzes, mock tests, notes, resource
              links and interview questions and convert them into course content.
            </p>
          </div>
          <button className="imp-btn imp-btn--ghost" onClick={downloadTemplate}>
            ⬇ Download template
          </button>
        </div>

        {done && (
          <div className="imp-done">
            <div className="imp-doneIcon">🎉</div>
            <h2>Imported {done.created} item{done.created === 1 ? "" : "s"} into {courseName}</h2>
            <div className="imp-chips">
              {Object.entries(done.breakdown || {}).map(([t, n]) => (
                <span key={t} className="imp-chip">
                  {TYPE_META[t]?.icon} {n} {TYPE_META[t]?.label}
                </span>
              ))}
            </div>
            {done.errors?.length > 0 && (
              <ul className="imp-warn">
                {done.errors.map((e, i) => (
                  <li key={i}>{e}</li>
                ))}
              </ul>
            )}
            <div className="imp-actions">
              <button className="imp-btn" onClick={() => navigate("/admin/content")}>
                View content
              </button>
              <button className="imp-btn imp-btn--ghost" onClick={() => setDone(null)}>
                Import another
              </button>
            </div>
          </div>
        )}

        {!done && (
          <>
            {/* Step 1: course */}
            <div className="imp-card">
              <h3><span className="imp-step">1</span> Choose the course</h3>
              <select
                className="imp-input"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              >
                <option value="">Select a course…</option>
                {courses.map((c) => (
                  <option key={c._id} value={c.slug}>
                    {c.icon} {c.title}
                  </option>
                ))}
              </select>
            </div>

            {/* Step 2: file or text */}
            <div className="imp-card">
              <h3><span className="imp-step">2</span> Add your document</h3>
              <div className="imp-tabs">
                <button
                  className={mode === "file" ? "imp-tab imp-tab--on" : "imp-tab"}
                  onClick={() => setMode("file")}
                >
                  Upload file
                </button>
                <button
                  className={mode === "text" ? "imp-tab imp-tab--on" : "imp-tab"}
                  onClick={() => setMode("text")}
                >
                  Paste text
                </button>
              </div>

              {mode === "file" ? (
                <div
                  className={`imp-drop ${dragOver ? "imp-drop--over" : ""}`}
                  onClick={() => fileRef.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOver(true);
                  }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOver(false);
                    pickFile(e.dataTransfer.files?.[0]);
                  }}
                >
                  <input
                    ref={fileRef}
                    type="file"
                    accept=".docx,.pdf,.txt,.md"
                    hidden
                    onChange={(e) => pickFile(e.target.files?.[0])}
                  />
                  <div className="imp-dropIcon">📂</div>
                  {file ? (
                    <p><b>{file.name}</b> ({Math.round(file.size / 1024)} KB). Click to change.</p>
                  ) : (
                    <p><b>Drag a file here</b> or click to browse<br /><small>.docx · .pdf · .txt · .md</small></p>
                  )}
                </div>
              ) : (
                <textarea
                  className="imp-input imp-textarea"
                  rows={10}
                  placeholder="Paste your questions, notes or links here, in the template format…"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                />
              )}

              <button className="imp-btn" disabled={!canAnalyze || parsing} onClick={analyze}>
                {parsing ? "Analyzing…" : "🔍 Analyze document"}
              </button>
            </div>

            {error && <p className="imp-error">{error}</p>}

            {/* Step 3: preview */}
            {result && (
              <div className="imp-card">
                <h3><span className="imp-step">3</span> Review what we found</h3>
                <p className="imp-sub">
                  From <b>{result.fileName}</b>: {result.items.length} item
                  {result.items.length === 1 ? "" : "s"}. Edit anything, remove what you don't want,
                  then save.
                </p>
                <div className="imp-chips">
                  {Object.entries(counts).map(([t, n]) => (
                    <span key={t} className="imp-chip">
                      {TYPE_META[t]?.icon} {n} {TYPE_META[t]?.label}
                    </span>
                  ))}
                </div>

                {result.warnings.length > 0 && (
                  <div className="imp-warnBox">
                    <b>⚠ {result.warnings.length} thing(s) need attention</b>
                    <ul className="imp-warn">
                      {result.warnings.map((w, i) => (
                        <li key={i}>{w}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {result.items.length === 0 && (
                  <p className="imp-sub">Nothing was detected. Check the template format.</p>
                )}

                {result.items.map((it, idx) => {
                  const isQ = QUESTION_TYPES.includes(it.type);
                  return (
                    <div key={idx} className="imp-item">
                      <div className="imp-itemTop">
                        <span className="imp-badge">
                          {TYPE_META[it.type]?.icon} {TYPE_META[it.type]?.label}
                        </span>

                        {isQ && (
                          <select
                            className="imp-mini"
                            value={it.type}
                            onChange={(e) => {
                              const t = e.target.value;
                              patch(idx, {
                                type: t,
                                duration:
                                  t === "mockTest"
                                    ? it.duration || Math.max(10, it.questionBank.length)
                                    : undefined,
                              });
                            }}
                          >
                            <option value="mcq">MCQ Set</option>
                            <option value="quiz">Quiz</option>
                            <option value="mockTest">Mock Test</option>
                          </select>
                        )}

                        <button className="imp-x" onClick={() => remove(idx)} title="Remove">
                          ✕
                        </button>
                      </div>

                      {it.type === "interviewQuestion" ? (
                        <>
                          <input
                            className="imp-input"
                            value={it.question}
                            onChange={(e) => patch(idx, { question: e.target.value })}
                          />
                          <textarea
                            className="imp-input"
                            rows={2}
                            value={it.answer}
                            onChange={(e) => patch(idx, { answer: e.target.value })}
                          />
                        </>
                      ) : (
                        <input
                          className="imp-input"
                          value={it.title || ""}
                          onChange={(e) => patch(idx, { title: e.target.value })}
                          placeholder="Title"
                        />
                      )}

                      <div className="imp-row">
                        <input
                          className="imp-input"
                          value={it.module || ""}
                          onChange={(e) => patch(idx, { module: e.target.value })}
                          placeholder="Module (e.g. Module 1: Arrays)"
                        />
                        {it.type === "note" && (
                          <input
                            className="imp-input"
                            value={it.subtopic || ""}
                            onChange={(e) => patch(idx, { subtopic: e.target.value })}
                            placeholder="Subtopic"
                          />
                        )}
                        {it.type === "mockTest" && (
                          <input
                            className="imp-input imp-input--sm"
                            type="number"
                            min="1"
                            value={it.duration || ""}
                            onChange={(e) => patch(idx, { duration: Number(e.target.value) })}
                            placeholder="Minutes"
                          />
                        )}
                      </div>

                      {it.type === "resource" && (
                        <p className="imp-meta">🔗 {it.url} <i>({it.source})</i></p>
                      )}
                      {it.type === "note" && (
                        <p className="imp-meta">{(it.body || "").slice(0, 180)}{it.body?.length > 180 ? "…" : ""}</p>
                      )}

                      {isQ && (
                        <>
                          <button
                            className="imp-link"
                            onClick={() => setOpen((o) => ({ ...o, [idx]: !o[idx] }))}
                          >
                            {open[idx] ? "▲ Hide" : "▼ Show"} {it.questionBank.length} question
                            {it.questionBank.length === 1 ? "" : "s"}
                          </button>
                          {open[idx] && (
                            <ol className="imp-qs">
                              {it.questionBank.map((q, qi) => (
                                <li key={qi}>
                                  <p>{q.questionText}</p>
                                  <ul>
                                    {q.options.map((o, oi) => (
                                      <li
                                        key={oi}
                                        className={oi === q.correctAnswerIndex ? "imp-correct" : ""}
                                      >
                                        {String.fromCharCode(65 + oi)}) {o}
                                        {oi === q.correctAnswerIndex && " ✔"}
                                      </li>
                                    ))}
                                  </ul>
                                </li>
                              ))}
                            </ol>
                          )}
                        </>
                      )}
                    </div>
                  );
                })}

                {result.items.length > 0 && (
                  <div className="imp-actions">
                    <button className="imp-btn" disabled={saving} onClick={save}>
                      {saving
                        ? "Saving…"
                        : `✅ Save ${result.items.length} item${result.items.length === 1 ? "" : "s"} to ${courseName}`}
                    </button>
                    <button className="imp-btn imp-btn--ghost" onClick={() => setResult(null)}>
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </AdminLayout>
  );
}