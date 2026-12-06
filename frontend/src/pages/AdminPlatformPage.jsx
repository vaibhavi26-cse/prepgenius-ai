import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import AdminLayout from "../layouts/AdminLayout";
import { platformStats } from "../services/api";
import "../styles/faculty.css";

const TYPE_LABEL = {
  note: "Notes", pdf: "PDFs", video: "Videos", quiz: "Quizzes", mcq: "MCQs", mockTest: "Mock tests",
  interviewQuestion: "Interview Qs", resource: "Resources", dsaProblem: "DSA problems", codingChallenge: "Coding challenges",
  companyQuestion: "Company Qs", resumeTemplate: "Resume templates",
};

export default function AdminPlatformPage() {
  const navigate = useNavigate();
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    platformStats()
      .then((r) => setD(r.data))
      .catch(() => setErr("Could not load platform stats. Is the backend running?"));
  }, []);

  const maxSignup = d ? Math.max(1, ...d.signups.map((s) => s.n)) : 1;
  const maxCourse = d ? Math.max(1, ...d.topCourses.map((c) => c.enrolled)) : 1;

  return (
    <AdminLayout>
      <div className="fp">
        <div className="fp-head">
          <div>
            <h1>Platform overview</h1>
            <p>Everything on PrepGenius at a glance: people, content and activity.</p>
          </div>
          <button className="fp-btn fp-btn--primary" onClick={() => navigate("/admin/users")}>Manage users & roles</button>
        </div>

        {err && <div className="fp-warn">{err}</div>}
        {!d ? (
          !err && <p className="fp-muted">Loading…</p>
        ) : (
          <>
            {d.users.pendingFaculty > 0 && (
              <div className="fp-warn" style={{ cursor: "pointer" }} onClick={() => navigate("/admin/users?status=pending")}>
                {d.users.pendingFaculty} faculty account(s) are waiting for your approval. Click to review.
              </div>
            )}
            <div className="fp-stats">
              <div className="fp-stat"><small>Students</small><b>{d.users.student}</b></div>
              <div className="fp-stat"><small>Faculty</small><b>{d.users.faculty}</b></div>
              <div className="fp-stat"><small>Courses · enrolments</small><b>{d.courses} <span style={{ fontSize: ".95rem", color: "#94a3b8" }}>· {d.enrollments}</span></b></div>
              <div className="fp-stat"><small>Open doubts</small><b>{d.doubts.open}</b></div>
            </div>
            <div className="fp-stats">
              <div className="fp-stat"><small>Quiz attempts</small><b>{d.activity.quizAttempts}</b></div>
              <div className="fp-stat"><small>Mock test attempts</small><b>{d.activity.mockAttempts}</b></div>
              <div className="fp-stat"><small>Game plays</small><b>{d.activity.gamePlays}</b></div>
              <div className="fp-stat"><small>Active game questions</small><b>{d.activity.gameQuestions}</b></div>
            </div>

            <div className="fp-grid2">
              <div className="fp-card">
                <h2>New sign-ups (last 14 days)</h2>
                <div style={{ display: "flex", alignItems: "flex-end", gap: 6, height: 120 }}>
                  {d.signups.map((s) => (
                    <div key={s.date} title={`${s.date}: ${s.n}`} style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "flex-end", alignItems: "center", height: "100%" }}>
                      <small style={{ color: "#64748b", fontSize: ".7rem" }}>{s.n || ""}</small>
                      <div style={{ width: "100%", height: `${(s.n / maxSignup) * 90}%`, minHeight: 3, background: s.n ? "#6366f1" : "#e2e8f0", borderRadius: 4 }} />
                    </div>
                  ))}
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", color: "#94a3b8", fontSize: ".72rem", marginTop: 6 }}>
                  <span>{d.signups[0].date.slice(5)}</span><span>{d.signups[d.signups.length - 1].date.slice(5)}</span>
                </div>
              </div>

              <div className="fp-card">
                <h2>Most joined courses</h2>
                {d.topCourses.length === 0 ? (
                  <p className="fp-muted">No enrolments yet.</p>
                ) : (
                  d.topCourses.map((c) => (
                    <div key={c.title} style={{ marginBottom: 10 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: ".88rem" }}><span>{c.title}</span><b>{c.enrolled}</b></div>
                      <div style={{ height: 8, background: "#f1f5f9", borderRadius: 99 }}>
                        <div style={{ width: `${(c.enrolled / maxCourse) * 100}%`, height: "100%", background: "#22c55e", borderRadius: 99 }} />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="fp-card">
              <h2>Content library</h2>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                {Object.entries(d.content).length === 0 ? (
                  <p className="fp-muted">No content yet.</p>
                ) : (
                  Object.entries(d.content).map(([t, n]) => (
                    <div key={t} className="fp-stat" style={{ minWidth: 120 }}><small>{TYPE_LABEL[t] || t}</small><b>{n}</b></div>
                  ))
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </AdminLayout>
  );
}
