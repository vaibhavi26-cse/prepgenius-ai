import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import AdminLayout from "../layouts/AdminLayout";
import SegBadge, { segKey } from "../components/faculty/SegBadge";
import { facultyOverview, facultyDemographics } from "../services/api";
import "../styles/faculty.css";

const ORDER = ["Strong", "Average", "Needs help", "Not started"];

export default function AdminOverviewPage() {
  const navigate = useNavigate();
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");
  const [demo, setDemo] = useState(null);
  const [demoTab, setDemoTab] = useState("gender");

  useEffect(() => { facultyDemographics().then((r) => setDemo(r.data)).catch(() => {}); }, []);

  useEffect(() => {
    facultyOverview()
      .then((r) => setD(r.data))
      .catch(() => setErr("Could not load the overview. Is the backend running?"));
  }, []);

  const total = d ? Object.values(d.segments).reduce((a, b) => a + b, 0) : 0;

  const StudentRow = ({ s }) => (
    <div className="fp-row" onClick={() => navigate(`/admin/students/${s._id}`)}>
      <span className="fp-av">{s.name?.charAt(0).toUpperCase()}</span>
      <div className="fp-row__info">
        <b>{s.name}</b>
        <small>{s.flags[0] || s.courses.join(", ") || s.email}</small>
      </div>
      <SegBadge segment={s.segment} />
      <span className="fp-score">{s.evaluation ?? "—"}</span>
    </div>
  );

  return (
    <AdminLayout>
      <div className="fp">
        <div className="fp-head">
          <div>
            <h1>Class overview</h1>
            <p>How your students are doing, grouped by how well they are learning.</p>
          </div>
          <button className="fp-btn fp-btn--primary" onClick={() => navigate("/admin/students")}>View all students</button>
        </div>

        {err && <div className="fp-warn">{err}</div>}
        {d && !d.mlAvailable && (
          <div className="fp-warn">Smart grouping is taking a break, so a simple rule is used for now.</div>
        )}

        {!d ? (
          !err && <p className="fp-muted">Loading…</p>
        ) : (
          <>
            <div className="fp-stats">
              <div className="fp-stat"><small>Students</small><b>{d.totals.students}</b></div>
              <div className="fp-stat"><small>Average readiness</small><b>{d.totals.avgReadiness}<span style={{ fontSize: ".9rem", color: "#94a3b8" }}>/100</span></b></div>
              <div className="fp-stat fp-stat--warn"><small>Need attention</small><b>{d.totals.atRisk}</b></div>
              <div className="fp-stat"><small>Doubts waiting for reply</small><b>{d.totals.waitingDoubts}</b></div>
            </div>

            <div className="fp-card">
              <h2>How your students are doing</h2>
              {total === 0 ? (
                <p className="fp-empty">No students yet.</p>
              ) : (
                <>
                  <div className="fp-seg">
                    {ORDER.map((k) => (
                      <span key={k} className={`fp-sCol--${segKey(k)}`} style={{ width: `${(100 * d.segments[k]) / total}%` }} title={`${k}: ${d.segments[k]}`} />
                    ))}
                  </div>
                  <div className="fp-legend">
                    {ORDER.map((k) => (
                      <span key={k}><i className={`fp-sCol--${segKey(k)}`} />{k}: <b>{d.segments[k]}</b></span>
                    ))}
                  </div>
                </>
              )}
            </div>

            {demo && demo.total > 0 && (
              <div className="fp-card">
                <h2>Who your students are</h2>
                <p className="fp-note">Anonymous counts from student profiles. Individual phone numbers, photos and birth dates are never shown here.</p>
                <div className="fp-demoTabs">
                  {[["gender", "Gender"], ["branch", "Branch"], ["semester", "Semester"], ["age", "Age group"], ["college", "College"], ["city", "City"]].map(([k, l]) => (
                    <button key={k} className={demoTab === k ? "on" : ""} onClick={() => setDemoTab(k)}>{l}</button>
                  ))}
                </div>
                <div className="fp-demoList">
                  {demo[demoTab].map((r) => (
                    <div key={r.label} className="fp-demoRow">
                      <span className="fp-demoName">{r.label}</span>
                      <div className="fp-demoBar"><i style={{ width: `${(100 * r.count) / demo.total}%` }} /></div>
                      <span className="fp-demoNum"><b>{r.count}</b> ({Math.round((100 * r.count) / demo.total)}%)</span>
                      <span className="fp-demoMeta">{r.avgReadiness !== null ? `avg readiness ${r.avgReadiness}` : "no scores yet"}{r.needsHelp ? ` · ${r.needsHelp} need help` : ""}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="fp-grid2">
              <div className="fp-card">
                <h2>🏆 Top students</h2>
                {d.top.length === 0 ? <p className="fp-empty">No scored students yet.</p> : <div className="fp-list">{d.top.map((s) => <StudentRow key={s._id} s={s} />)}</div>}
              </div>
              <div className="fp-card">
                <h2>⚠️ Need attention</h2>
                {d.needHelp.length === 0 ? <p className="fp-empty">Nobody is at risk right now.</p> : <div className="fp-list">{d.needHelp.map((s) => <StudentRow key={s._id} s={s} />)}</div>}
              </div>
            </div>
          </>
        )}
      </div>
    </AdminLayout>
  );
}
