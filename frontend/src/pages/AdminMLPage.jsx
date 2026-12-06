import { useState, useEffect } from "react";
import AdminLayout from "../layouts/AdminLayout";
import { facultyMlInfo } from "../services/api";
import "../styles/faculty.css";

const ModelTable = ({ results, best, cols }) => (
  <table className="fp-table">
    <thead><tr><th>Algorithm</th>{cols.map((c) => <th key={c.k}>{c.label}</th>)}</tr></thead>
    <tbody>
      {Object.entries(results).map(([name, m]) => (
        <tr key={name} style={{ cursor: "default" }}>
          <td><b>{name}</b> {name === best && <span className="fp-badge fp-badge--Strong">selected</span>}</td>
          {cols.map((c) => <td key={c.k}>{c.fmt(m[c.k])}</td>)}
        </tr>
      ))}
    </tbody>
  </table>
);

export default function AdminMLPage() {
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    facultyMlInfo().then((r) => setD(r.data)).catch(() => setErr("Could not load ML information."));
  }, []);

  const m = d?.models;

  return (
    <AdminLayout>
      <div className="fp">
        <div className="fp-head">
          <div>
            <h1>Model Lab</h1>
            <p>The machine-learning models behind PrepGenius: how they were compared and what they say about your class.</p>
          </div>
          {d && <span className={`fp-badge ${d.online ? "fp-badge--Strong" : "fp-badge--Needs"}`}>ML service {d.online ? "online" : "offline"}</span>}
        </div>
        <div className="fp-datanote">The models were trained on a generated dataset of 6,000 student records. They will be retrained on real student data as the platform grows. Only the admin can see this page.</div>
        {err && <div className="fp-warn">{err}</div>}
        {d && !d.online && <div className="fp-warn">The ML service is not reachable. Start it with <code>uvicorn main:app --reload --port 8000</code> in the ml-service folder.</div>}

        {m?.weak_topic && (
          <div className="fp-card">
            <h2>1. Weak-topic classifier <span className="fp-muted" style={{ fontWeight: 500 }}>· supervised classification</span></h2>
            <p className="fp-muted" style={{ marginTop: -6 }}>Predicts whether a student is weak, average or strong in a topic from accuracy, attempts, time per question, trend and recency.</p>
            <div className="fp-tableWrap">
              <ModelTable results={m.weak_topic.results} best={m.weak_topic.best}
                cols={[{ k: "cv_accuracy", label: "Cross-val accuracy", fmt: (v) => `${(v * 100).toFixed(1)}%` }, { k: "test_accuracy", label: "Test accuracy", fmt: (v) => `${(v * 100).toFixed(1)}%` }]} />
            </div>
          </div>
        )}

        {m?.readiness && (
          <div className="fp-card">
            <h2>2. Placement-readiness predictor <span className="fp-muted" style={{ fontWeight: 500 }}>· supervised regression</span></h2>
            <p className="fp-muted" style={{ marginTop: -6 }}>Predicts a 0-100 readiness score from 7 behaviour features. MAE is the average error in points; R² is how much variation the model explains.</p>
            <div className="fp-tableWrap">
              <ModelTable results={m.readiness.results} best={m.readiness.best}
                cols={[{ k: "MAE", label: "MAE (points)", fmt: (v) => v.toFixed(2) }, { k: "R2", label: "R² score", fmt: (v) => v.toFixed(4) }]} />
            </div>
          </div>
        )}

        {m?.segmentation && (
          <div className="fp-card">
            <h2>3. Student segmentation <span className="fp-muted" style={{ fontWeight: 500 }}>· unsupervised clustering</span></h2>
            <p className="fp-muted" style={{ marginTop: -6 }}>
              {m.segmentation.algorithm} with k = {m.segmentation.k} on {m.segmentation.samples.toLocaleString()} samples. Silhouette score: <b>{m.segmentation.silhouette}</b> (range -1 to 1; clusters of behaviour overlap naturally, so a moderate value is expected).
            </p>
            <div className="fp-tableWrap">
              <table className="fp-table">
                <thead><tr><th>Group</th><th>Share</th><th>Avg readiness</th><th>Quiz %</th><th>Mock %</th><th>Streak</th><th>Notes read %</th></tr></thead>
                <tbody>
                  {[...m.segmentation.clusters].reverse().map((c) => (
                    <tr key={c.name} style={{ cursor: "default" }}>
                      <td><b>{c.name}</b></td>
                      <td>{c.share_pct}%</td>
                      <td>{c.avg_readiness}</td>
                      <td>{c.centroid.quiz_accuracy}</td>
                      <td>{c.centroid.mock_score}</td>
                      <td>{c.centroid.streak_days}d</td>
                      <td>{c.centroid.notes_read_pct}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="fp-card">
          <h2>4. Content recommender <span className="fp-muted" style={{ fontWeight: 500 }}>· TF-IDF + cosine similarity</span></h2>
          <p className="fp-muted" style={{ margin: 0 }}>Needs no training. It matches a student's wrong-answer text against notes and videos to suggest what to revise in the Mistake Garden and Weak Topics card.</p>
        </div>

        <div className="fp-card">
          <h2>Weakest topics across your class</h2>
          {!d ? <p className="fp-muted">Loading…</p> : d.classTopics.length === 0 ? (
            <p className="fp-empty">Topic data appears once students attempt quizzes and mock tests.</p>
          ) : d.classTopics.map((t) => (
            <div className="fp-bar" key={t.subject + t.module}>
              <div className="fp-bar__top"><span>{t.module} <small className="fp-muted">({t.subject} · {t.students} student{t.students > 1 ? "s" : ""})</small></span><b>{t.accuracy}%</b></div>
              <div className="fp-bar__track"><div className="fp-bar__fill" style={{ width: `${t.accuracy}%` }} /></div>
            </div>
          ))}
        </div>

        <div className="fp-warn">
          <b>Honesty note:</b> the three trained models learn from simulated training data (so they work from day one), while every prediction on this site uses real student activity as input.
        </div>
      </div>
    </AdminLayout>
  );
}
