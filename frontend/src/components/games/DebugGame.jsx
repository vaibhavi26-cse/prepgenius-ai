import { useState, useRef } from "react";
import useQuestions from "./useQuestions";

// Debug the Bug: read the code and pick what is wrong. Explanation after every answer.
export default function DebugGame({ onFinish }) {
  const { loading, error, questions } = useQuestions("debug");
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState(null);
  const rounds = useRef([]);
  const t0 = useRef(Date.now());
  const qStart = useRef(Date.now());

  if (loading) return <p className="gm-muted">Loading questions…</p>;
  if (error) return <p className="gm-err">{error}</p>;
  if (!questions.length) return <p className="gm-muted">No debugging questions yet. Ask your faculty to add some.</p>;

  const q = questions[i];
  const last = i + 1 >= questions.length;

  const answer = (idx) => {
    if (picked !== null) return;
    rounds.current.push({ key: q.topic, correct: idx === q.answerIndex, timeMs: Date.now() - qStart.current });
    setPicked(idx);
  };

  const next = () => {
    if (last) {
      const r = rounds.current;
      const ok = r.filter((x) => x.correct).length;
      return onFinish({ score: ok * 15, accuracy: (ok / r.length) * 100, timeMs: Date.now() - t0.current, level: ok, rounds: r });
    }
    setI(i + 1);
    setPicked(null);
    qStart.current = Date.now();
  };

  return (
    <div className="gm-play">
      <div className="gm-bar">
        <span>Bug {i + 1} / {questions.length}</span>
        <span className="gm-tag">{q.topic}</span>
      </div>
      <h3 className="gm-q">{q.question}</h3>
      {q.code && <pre className="gm-code">{q.code}</pre>}
      <div className="gm-opts gm-opts--one">
        {q.options.map((o, idx) => (
          <button
            key={idx}
            className={`gm-opt gm-opt--left ${picked !== null && idx === q.answerIndex ? "ok" : ""} ${picked === idx && idx !== q.answerIndex ? "bad" : ""}`}
            onClick={() => answer(idx)}
            disabled={picked !== null}
          >
            {o}
          </button>
        ))}
      </div>
      {picked !== null && (
        <div className="gm-explain">
          <b>{picked === q.answerIndex ? "✅ Bug found." : "❌ Not quite."}</b> {q.explanation}
          <div><button className="gm-btn gm-btn--primary" onClick={next}>{last ? "See result" : "Next bug →"}</button></div>
        </div>
      )}
    </div>
  );
}
