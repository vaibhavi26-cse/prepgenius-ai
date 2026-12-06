import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import AdminLayout from "../layouts/AdminLayout";
import SegBadge from "../components/faculty/SegBadge";
import { facultyStudents } from "../services/api";
import "../styles/faculty.css";

const TABS = ["All", "Strong", "Average", "Needs help", "Not started"];

const Mini = ({ v }) =>
  v === null || v === undefined ? <span className="fp-muted">—</span> : (
    <div className="fp-mini"><div><i style={{ width: `${Math.min(100, v)}%` }} /></div><span>{Math.round(v)}</span></div>
  );

export default function AdminStudentsPage() {
  const navigate = useNavigate();
  const [rows, setRows] = useState([]);
  const [ml, setMl] = useState(true);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("All");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("evaluation");

  // student report for faculty meetings (opens in Excel)
  const downloadReport = () => {
    const head = ["Name", "Email", "Group", "Evaluation", "Readiness", "Quiz accuracy %", "Mock score %", "Progress %", "Streak days", "Game score", "Days inactive", "Open doubts", "Alerts"];
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const lines = rows.map((r) =>
      [r.name, r.email, r.segment, r.evaluation, r.readiness, r.quizAccuracy, r.mockScore, r.progress, r.streak, r.game?.overall, r.daysInactive, r.openDoubts, (r.flags || []).join("; ")].map(esc).join(",")
    );
    const blob = new Blob(["\uFEFF" + [head.map(esc).join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `student-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  useEffect(() => {
    facultyStudents()
      .then((r) => { setRows(r.data.students); setMl(r.data.mlAvailable); })
      .catch((e) => console.error(e))
      .finally(() => setLoading(false));
  }, []);

  const shown = useMemo(() => {
    let l = rows.filter((s) => (tab === "All" || s.segment === tab) &&
      (!q.trim() || s.name.toLowerCase().includes(q.toLowerCase()) || s.email.toLowerCase().includes(q.toLowerCase())));
    const by = {
      evaluation: (a, b) => (b.evaluation ?? -1) - (a.evaluation ?? -1),
      lowest: (a, b) => (a.evaluation ?? 999) - (b.evaluation ?? 999),
      name: (a, b) => a.name.localeCompare(b.name),
      inactive: (a, b) => (b.daysInactive ?? 999) - (a.daysInactive ?? 999),
    };
    return [...l].sort(by[sort]);
  }, [rows, tab, q, sort]);

  const count = (t) => (t === "All" ? rows.length : rows.filter((s) => s.segment === t).length);

  return (
    <AdminLayout>
      <div className="fp">
        <div className="fp-head">
          <div>
            <h1>Students</h1>
            <p>Every student evaluated on quizzes, mock tests, streaks, notes and games.</p>
          </div>
          <button className="fp-btn" onClick={downloadReport} disabled={!rows.length}>⬇ Download report (CSV)</button>
        </div>
        {!ml && <div className="fp-warn">Smart grouping is taking a break, so a simple rule is used for now.</div>}

        <div className="fp-card" style={{ padding: 0 }}>
          <div className="fp-toolbar" style={{ padding: 14, margin: 0, borderBottom: "1px solid #eef1f6" }}>
            <input className="fp-input" style={{ flex: 1, minWidth: 200 }} placeholder="Search by name or email…" value={q} onChange={(e) => setQ(e.target.value)} />
            <div className="fp-tabs">
              {TABS.map((t) => (<button key={t} className={tab === t ? "on" : ""} onClick={() => setTab(t)}>{t} ({count(t)})</button>))}
            </div>
            <select className="fp-input" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="evaluation">Best first</option>
              <option value="lowest">Lowest first</option>
              <option value="inactive">Most inactive</option>
              <option value="name">Name A–Z</option>
            </select>
          </div>
          <div className="fp-tableWrap">
            <table className="fp-table">
              <thead>
                <tr><th>Student</th><th>Group</th><th>Evaluation</th><th>Quiz %</th><th>Mock %</th><th>Games</th><th>Streak</th><th>Last active</th><th>Alerts</th></tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan="9" className="fp-empty">Loading students…</td></tr>
                ) : shown.length === 0 ? (
                  <tr><td colSpan="9" className="fp-empty">No students match.</td></tr>
                ) : shown.map((s) => (
                  <tr key={s._id} onClick={() => navigate(`/admin/students/${s._id}`)}>
                    <td><div className="fp-row" style={{ padding: 0, border: 0 }}><span className="fp-av">{s.name?.charAt(0).toUpperCase()}</span><div className="fp-row__info"><b>{s.name}</b><small>{s.email}</small></div></div></td>
                    <td><SegBadge segment={s.segment} /></td>
                    <td><Mini v={s.evaluation} /></td>
                    <td><Mini v={s.quizAccuracy} /></td>
                    <td><Mini v={s.mockScore} /></td>
                    <td><Mini v={s.game.overall} /></td>
                    <td>{s.streak}d</td>
                    <td className="fp-muted">{s.daysInactive === null ? "Never" : s.daysInactive === 0 ? "Today" : `${s.daysInactive}d ago`}</td>
                    <td>{s.flags.slice(0, 2).map((f) => <span key={f} className="fp-flag">{f}</span>)}{s.flags.length > 2 && <span className="fp-muted">+{s.flags.length - 2}</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
