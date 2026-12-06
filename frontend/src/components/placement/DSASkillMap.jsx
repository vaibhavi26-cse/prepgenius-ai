import { Target, TrendingUp, CheckCircle2, Circle } from "lucide-react";

const LEVEL = {
  Strong: { label: "⭐ Mastered", cls: "good", hint: "Great job! You know this topic well." },
  Average: { label: "💪 Getting better", cls: "mid", hint: "You are getting there. Solve a few more!" },
  Weak: { label: "🎯 Needs practice", cls: "low", hint: "Revise this topic first, then try again." },
  "Not started": { label: "🌱 Not started", cls: "none", hint: "Pick the first problem to begin." },
};

// Topic-wise mastery map (levels come from the trained weak-topic model, but students only see friendly words).
export default function DSASkillMap({ data, activeTopic, onPractice, onSolveNext }) {
  if (!data || !data.topics?.length) return null;
  const focus = data.topics.find((t) => t.module === data.focus);
  const counts = { Strong: 0, Average: 0, Weak: 0, "Not started": 0 };
  data.topics.forEach((t) => (counts[t.level] = (counts[t.level] || 0) + 1));

  return (
    <div className="sm">
      <div className="sm-head">
        <div>
          <h3>Your DSA skill map</h3>
          <p>Each card is one topic. We look at how often your code passes, how many tries you took and how recently you practised, then tell you where to focus. 🚀</p>
        </div>
        <div className="sm-legend">
          <span className="good">⭐ {counts.Strong} mastered</span>
          <span className="mid">💪 {counts.Average} improving</span>
          <span className="low">🎯 {counts.Weak} need practice</span>
          <span className="none">🌱 {counts["Not started"]} not started</span>
        </div>
      </div>

      {focus && (
        <div className="sm-focus">
          <Target size={20} />
          <div>
            <b>Focus on {focus.module} next</b>
            <span>{focus.level === "Weak" ? "This is the topic where you need the most practice right now." : "You have not started this topic yet. A good place to begin!"}</span>
          </div>
          {focus.next && <button onClick={() => onSolveNext(focus.next._id)}>Solve {focus.next.title}</button>}
        </div>
      )}

      <div className="sm-grid">
        {data.topics.map((t) => {
          const L = LEVEL[t.level] || LEVEL["Not started"];
          const pct = t.total ? Math.round((t.solved / t.total) * 100) : 0;
          return (
            <div key={t.module} className={`sm-card sm-card--${L.cls} ${activeTopic === t.module ? "sm-card--active" : ""}`}>
              <div className="sm-top">
                <b>{t.module}</b>
                <span className={`sm-badge sm-badge--${L.cls}`}>{L.label}</span>
              </div>
              <div className="sm-bar"><i style={{ width: `${pct}%` }} /></div>
              <div className="sm-nums">
                <span><CheckCircle2 size={13} /> {t.solved} of {t.total} solved</span>
                {t.attempts > 0 ? <span><TrendingUp size={13} /> {t.accuracyPct}% tests passed</span> : <span><Circle size={13} /> no attempts yet</span>}
              </div>
              <p className="sm-hint">
                {L.hint}
                
              </p>
              <div className="sm-actions">
                <button onClick={() => onPractice(activeTopic === t.module ? "All" : t.module)}>{activeTopic === t.module ? "Show all topics" : "View problems"}</button>
                {t.next && <button className="primary" onClick={() => onSolveNext(t.next._id)}>Solve next</button>}
              </div>
            </div>
          );
        })}
      </div>
      
    </div>
  );
}
