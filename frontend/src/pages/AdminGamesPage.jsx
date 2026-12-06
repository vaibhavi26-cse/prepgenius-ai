import { useState, useEffect, useCallback } from "react";
import AdminLayout from "../layouts/AdminLayout";
import {
  adminGameQuestions,
  adminCreateGameQuestion,
  adminUpdateGameQuestion,
  adminDeleteGameQuestion,
  adminBulkGameQuestions,
  adminGameSetting,
} from "../services/api";
import "../styles/adminGames.css";

const GAMES = {
  aptitude: { name: "Aptitude Blitz", icon: "⚡", timeLabel: "Total time (seconds)", countLabel: "Questions in the pool" },
  quickfire: { name: "Interview Quickfire", icon: "🎯", timeLabel: "Seconds per question (0 = no timer)", countLabel: "Questions per play" },
  debug: { name: "Debug the Bug", icon: "🐞", timeLabel: null, countLabel: "Questions per play" },
};
const EMPTY = { game: "aptitude", topic: "", difficulty: "Medium", question: "", code: "", options: ["", "", "", ""], answerIndex: 0, explanation: "", active: true };
const SAMPLE = `[
  {
    "game": "aptitude",
    "topic": "Percentages",
    "difficulty": "Easy",
    "question": "What is 10% of 250?",
    "options": ["20", "25", "30", "35"],
    "answerIndex": 1,
    "explanation": "10% of 250 = 25."
  }
]`;

export default function AdminGamesPage() {
  const [data, setData] = useState({ questions: [], byGame: [], topics: [], settings: {} });
  const [loading, setLoading] = useState(true);
  const [f, setF] = useState({ game: "", topic: "", active: "", q: "" });
  const [edit, setEdit] = useState(null);
  const [err, setErr] = useState("");
  const [showBulk, setShowBulk] = useState(false);
  const [bulk, setBulk] = useState("");
  const [bulkMsg, setBulkMsg] = useState("");
  const [toast, setToast] = useState("");

  const load = useCallback(async () => {
    try {
      const params = {};
      Object.entries(f).forEach(([k, v]) => v && (params[k] = v));
      const r = await adminGameQuestions(params);
      setData(r.data);
    } finally {
      setLoading(false);
    }
  }, [f]);

  useEffect(() => {
    load();
  }, [load]);

  const flash = (m) => {
    setToast(m);
    setTimeout(() => setToast(""), 2200);
  };

  const countOf = (g) => data.byGame.find((x) => x._id === g) || { total: 0, active: 0 };

  const saveSetting = async (game, patch) => {
    const r = await adminGameSetting(game, patch);
    setData((d) => ({ ...d, settings: r.data.settings }));
    flash("Setting saved");
  };

  const save = async (e) => {
    e.preventDefault();
    setErr("");
    try {
      const body = { ...edit, options: edit.options.filter((o) => o.trim()) };
      if (edit._id) await adminUpdateGameQuestion(edit._id, body);
      else await adminCreateGameQuestion(body);
      setEdit(null);
      flash("Question saved");
      load();
    } catch (ex) {
      setErr(ex.response?.data?.message || "Could not save.");
    }
  };

  const remove = async (q) => {
    if (!window.confirm("Delete this question?")) return;
    await adminDeleteGameQuestion(q._id);
    load();
  };

  const toggle = async (q) => {
    await adminUpdateGameQuestion(q._id, { ...q, active: !q.active });
    load();
  };

  const runBulk = async () => {
    setBulkMsg("");
    let list;
    try {
      list = JSON.parse(bulk);
    } catch {
      return setBulkMsg("That is not valid JSON. Check commas and quotes.");
    }
    try {
      const r = await adminBulkGameQuestions(list);
      setBulkMsg(`Added ${r.data.added} question(s).${r.data.errors.length ? " Skipped: " + r.data.errors.join("; ") : ""}`);
      load();
    } catch (ex) {
      setBulkMsg(ex.response?.data?.message || "Import failed.");
    }
  };

  const setOpt = (i, v) => setEdit((x) => ({ ...x, options: x.options.map((o, k) => (k === i ? v : o)) }));

  return (
    <AdminLayout>
      <div className="agm">
        <div className="agm-head">
          <div>
            <h1>Games & Questions</h1>
            <p>Control what students see in the placement games: questions, topics, time limits and on/off.</p>
          </div>
          <div className="agm-headBtns">
            <button className="agm-btn" onClick={() => { setShowBulk(true); setBulk(SAMPLE); setBulkMsg(""); }}>⇪ Bulk import</button>
            <button className="agm-btn agm-btn--primary" onClick={() => { setEdit({ ...EMPTY }); setErr(""); }}>＋ Add question</button>
          </div>
        </div>

        <div className="agm-settings">
          {Object.entries(GAMES).map(([g, meta]) => {
            const s = data.settings[g];
            const c = countOf(g);
            if (!s) return null;
            return (
              <div key={g} className="agm-set">
                <div className="agm-set__top">
                  <h3>{meta.icon} {meta.name}</h3>
                  <label className="agm-switch">
                    <input type="checkbox" checked={s.enabled} onChange={(e) => saveSetting(g, { enabled: e.target.checked })} />
                    <span>{s.enabled ? "On" : "Off"}</span>
                  </label>
                </div>
                <p className="agm-muted">{c.active} active of {c.total} questions</p>
                <div className="agm-set__row">
                  {meta.timeLabel && (
                    <label>{meta.timeLabel}
                      <input type="number" min="0" max="600" defaultValue={s.timeLimitSec} onBlur={(e) => saveSetting(g, { timeLimitSec: Number(e.target.value) })} />
                    </label>
                  )}
                  <label>{meta.countLabel}
                    <input type="number" min="3" max="60" defaultValue={s.questionCount} onBlur={(e) => saveSetting(g, { questionCount: Number(e.target.value) })} />
                  </label>
                </div>
              </div>
            );
          })}
        </div>

        <div className="agm-filters">
          <input placeholder="Search questions…" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} />
          <select value={f.game} onChange={(e) => setF({ ...f, game: e.target.value })}>
            <option value="">All games</option>
            {Object.entries(GAMES).map(([g, m]) => <option key={g} value={g}>{m.name}</option>)}
          </select>
          <select value={f.topic} onChange={(e) => setF({ ...f, topic: e.target.value })}>
            <option value="">All topics</option>
            {data.topics.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <select value={f.active} onChange={(e) => setF({ ...f, active: e.target.value })}>
            <option value="">Active + inactive</option>
            <option value="true">Active only</option>
            <option value="false">Inactive only</option>
          </select>
        </div>

        <div className="agm-tableWrap">
          <table className="agm-table">
            <thead>
              <tr><th>Question</th><th>Game</th><th>Topic</th><th>Level</th><th>Active</th><th /></tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="6" className="agm-muted">Loading…</td></tr>
              ) : data.questions.length === 0 ? (
                <tr><td colSpan="6" className="agm-muted">No questions yet. Add one, or run the seed script for starter questions.</td></tr>
              ) : (
                data.questions.map((q) => (
                  <tr key={q._id} className={q.active ? "" : "agm-off"}>
                    <td className="agm-q">{q.question}</td>
                    <td>{GAMES[q.game]?.name}</td>
                    <td><span className="agm-chip">{q.topic}</span></td>
                    <td>{q.difficulty}</td>
                    <td><input type="checkbox" checked={q.active} onChange={() => toggle(q)} /></td>
                    <td className="agm-actions">
                      <button onClick={() => { setEdit({ ...q, options: [...q.options, "", "", "", ""].slice(0, Math.max(4, q.options.length)) }); setErr(""); }}>Edit</button>
                      <button className="danger" onClick={() => remove(q)}>Delete</button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {toast && <div className="agm-toast">{toast}</div>}
      </div>

      {edit && (
        <div className="agm-overlay" onClick={() => setEdit(null)}>
          <form className="agm-modal" onClick={(e) => e.stopPropagation()} onSubmit={save}>
            <h2>{edit._id ? "Edit question" : "Add question"}</h2>
            {err && <p className="agm-err">{err}</p>}
            <div className="agm-grid2">
              <label>Game
                <select value={edit.game} onChange={(e) => setEdit({ ...edit, game: e.target.value })}>
                  {Object.entries(GAMES).map(([g, m]) => <option key={g} value={g}>{m.name}</option>)}
                </select>
              </label>
              <label>Difficulty
                <select value={edit.difficulty} onChange={(e) => setEdit({ ...edit, difficulty: e.target.value })}>
                  <option>Easy</option><option>Medium</option><option>Hard</option>
                </select>
              </label>
            </div>
            <label>Topic
              <input list="agm-topics" placeholder="e.g. Percentages, DBMS, Loops" value={edit.topic} onChange={(e) => setEdit({ ...edit, topic: e.target.value })} />
              <datalist id="agm-topics">{data.topics.map((t) => <option key={t} value={t} />)}</datalist>
            </label>
            <label>Question
              <textarea rows={2} value={edit.question} onChange={(e) => setEdit({ ...edit, question: e.target.value })} />
            </label>
            {edit.game === "debug" && (
              <label>Code snippet
                <textarea className="agm-mono" rows={6} value={edit.code} onChange={(e) => setEdit({ ...edit, code: e.target.value })} />
              </label>
            )}
            <p className="agm-label">Options (select the correct one)</p>
            {edit.options.map((o, i) => (
              <div key={i} className="agm-opt">
                <input type="radio" name="correct" checked={edit.answerIndex === i} onChange={() => setEdit({ ...edit, answerIndex: i })} />
                <input placeholder={`Option ${i + 1}`} value={o} onChange={(e) => setOpt(i, e.target.value)} />
              </div>
            ))}
            {edit.options.length < 6 && (
              <button type="button" className="agm-link" onClick={() => setEdit({ ...edit, options: [...edit.options, ""] })}>＋ Add option</button>
            )}
            <label>Explanation (shown after answering)
              <textarea rows={2} value={edit.explanation} onChange={(e) => setEdit({ ...edit, explanation: e.target.value })} />
            </label>
            <div className="agm-modalBtns">
              <button type="button" className="agm-btn" onClick={() => setEdit(null)}>Cancel</button>
              <button className="agm-btn agm-btn--primary">Save</button>
            </div>
          </form>
        </div>
      )}

      {showBulk && (
        <div className="agm-overlay" onClick={() => setShowBulk(false)}>
          <div className="agm-modal" onClick={(e) => e.stopPropagation()}>
            <h2>Bulk import</h2>
            <p className="agm-muted">Paste a JSON list. Each item needs game, topic, question, options and answerIndex (0 = first option).</p>
            <textarea className="agm-mono" rows={12} value={bulk} onChange={(e) => setBulk(e.target.value)} />
            {bulkMsg && <p className="agm-note">{bulkMsg}</p>}
            <div className="agm-modalBtns">
              <button className="agm-btn" onClick={() => setShowBulk(false)}>Close</button>
              <button className="agm-btn agm-btn--primary" onClick={runBulk}>Import</button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
