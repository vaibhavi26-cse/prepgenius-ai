import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import AdminLayout from "../layouts/AdminLayout";
import SegBadge from "../components/faculty/SegBadge";
import { facultyStudent, facultyNudge } from "../services/api";
import "../styles/faculty.css";

const Bar = ({ label, value }) => (
  <div className="fp-bar">
    <div className="fp-bar__top"><span>{label}</span><b>{value}</b></div>
    <div className="fp-bar__track"><div className="fp-bar__fill" style={{ width: `${Math.min(100, value)}%` }} /></div>
  </div>
);

export default function AdminStudentDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [s, setS] = useState(null);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [sent, setSent] = useState("");

  useEffect(() => {
    facultyStudent(id).then((r) => setS(r.data.student)).catch(() => setErr("Could not load this student."));
  }, [id]);

  const nudge = async () => {
    if (!msg.trim()) return;
    try {
      await facultyNudge(id, msg.trim());
      setMsg("");
      setSent("Sent. The student will see it in their notifications.");
    } catch {
      setSent("Could not send the message.");
    }
    setTimeout(() => setSent(""), 3000);
  };

  if (err) return <AdminLayout><p className="fp-warn">{err}</p></AdminLayout>;
  if (!s) return <AdminLayout><p className="fp-muted">Loading…</p></AdminLayout>;

  const f = s.features;
  const gi = s.gameInsights;

  return (
    <AdminLayout>
      <div className="fp">
        <button className="fp-back" onClick={() => navigate("/admin/students")}>← All students</button>

        <div className="fp-card fp-hero">
          <span className="fp-av fp-hero__av">{s.name?.charAt(0).toUpperCase()}</span>
          <div className="fp-hero__main">
            <h1>{s.name}</h1>
            <small>{s.email}{s.college ? ` · ${s.college}` : ""}{s.branch ? ` · ${s.branch}` : ""}</small>
            <div style={{ marginTop: 8 }}>
              <SegBadge segment={s.segment} />
              {s.confidence > 0 && <span className="fp-muted" style={{ marginLeft: 8, fontSize: ".8rem" }}>how sure we are {Math.round(s.confidence * 100)}%</span>}
            </div>
          </div>
          <div className="fp-ring"><b>{s.readiness ?? "—"}</b><small>Readiness score</small></div>
          <div className="fp-ring"><b>{s.evaluation ?? "—"}</b><small>Overall evaluation</small></div>
        </div>

        {!s.enrolled ? (
          <div className="fp-card"><p className="fp-empty">This student has not enrolled in any course yet.</p></div>
        ) : (
          <>
            <div className="fp-card">
              <h2>Performance signals</h2>
              <div className="fp-tiles">
                <div className="fp-tile"><b>{Math.round(f.progress_pct)}%</b><small>Course progress</small></div>
                <div className="fp-tile"><b>{Math.round(f.quiz_accuracy)}%</b><small>Quiz accuracy</small></div>
                <div className="fp-tile"><b>{Math.round(f.mock_score)}%</b><small>Mock score</small></div>
                <div className="fp-tile"><b>{s.counts.mocks}</b><small>Mocks taken</small></div>
                <div className="fp-tile"><b>{Math.round(f.notes_read_pct)}%</b><small>Notes read</small></div>
                <div className="fp-tile"><b>{f.streak_days}d</b><small>Study streak</small></div>
              </div>
              {s.flags.length > 0 && (
                <div style={{ marginTop: 14 }}>{s.flags.map((x) => <span key={x} className="fp-flag">{x}</span>)}</div>
              )}
              <p className="fp-note">
                Last active: {s.lastActive ? new Date(s.lastActive).toLocaleDateString() : "never"} · Courses: {s.courses.join(", ")}
              </p>
            </div>

            <div className="fp-grid2">
              <div className="fp-card">
                <h2>Weak topics</h2>
                {s.weakTopics.length === 0 ? <p className="fp-empty">No weak topics detected.</p> : s.weakTopics.map((t) => (
                  <div className="fp-topic" key={t.subject + t.module}><span>{t.module} <small className="fp-muted">({t.subject})</small></span><b style={{ color: "#dc2626" }}>{t.accuracy}%</b></div>
                ))}
                <h2 style={{ marginTop: 18 }}>Strong topics</h2>
                {s.strongTopics.length === 0 ? <p className="fp-empty">None yet.</p> : s.strongTopics.map((t) => (
                  <div className="fp-topic" key={t.subject + t.module}><span>{t.module} <small className="fp-muted">({t.subject})</small></span><b style={{ color: "#16a34a" }}>{t.accuracy}%</b></div>
                ))}
              </div>

              <div className="fp-card">
                <h2>Game skills {gi.overall != null && <span className="fp-muted" style={{ fontWeight: 500 }}>· {gi.overall}/100</span>}</h2>
                {gi.skills.length === 0 ? <p className="fp-empty">This student has not played the learning games.</p> : gi.skills.map((k) => <Bar key={k.key} label={k.label} value={k.value} />)}
                {gi.insights.length > 0 && (
                  <ul className="fp-ul" style={{ marginTop: 12 }}>{gi.insights.slice(0, 3).map((t, i) => <li key={i}>{t}</li>)}</ul>
                )}
              </div>
            </div>
          </>
        )}

        <div className="fp-grid2">
          <div className="fp-card">
            <h2>🤝 Suggested peer mentors</h2>
            {s.mentors.length === 0 ? (
              <p className="fp-empty">{s.segment === "Strong" ? "This student could be a mentor for others." : "No strong classmates share this student's courses yet."}</p>
            ) : s.mentors.map((m) => (
              <div className="fp-row" key={m._id} onClick={() => navigate(`/admin/students/${m._id}`)}>
                <span className="fp-av">{m.name.charAt(0).toUpperCase()}</span>
                <div className="fp-row__info"><b>{m.name}</b><small>{m.sharedCourses.join(", ")}</small></div>
                <span className="fp-score">{m.readiness}</span>
              </div>
            ))}
            <p className="fp-note">Matched by doing well in the same courses, ranked by readiness score.</p>
          </div>

          <div className="fp-card fp-nudge">
            <h2>Send a nudge</h2>
            <textarea className="fp-input" rows={3} placeholder="e.g. Great start! Try the Arrays mock test this week." value={msg} onChange={(e) => setMsg(e.target.value)} />
            <button className="fp-btn fp-btn--primary" onClick={nudge} disabled={!msg.trim()}>Send notification</button>
            {sent && <p className="fp-note">{sent}</p>}
            {s.doubts.length > 0 && (
              <>
                <h2 style={{ marginTop: 18 }}>Recent doubts</h2>
                {s.doubts.map((d) => (
                  <div className="fp-topic" key={d._id}><span>{d.title}</span><b style={{ color: d.status === "open" ? "#d97706" : "#16a34a", textTransform: "capitalize" }}>{d.status}</b></div>
                ))}
                <button className="fp-btn" style={{ marginTop: 10 }} onClick={() => navigate("/admin/doubts")}>Open doubts inbox</button>
              </>
            )}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
