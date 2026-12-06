import { useState, useEffect, useRef } from "react";
import useQuestions from "./useQuestions";

// Interview Quickfire: technical questions, 3 lives, a timer on every question.
const LIVES = 3;

export default function QuickfireGame({ onFinish }) {
  const { loading, error, questions, settings } = useQuestions("quickfire");
  const perQ = settings?.timeLimitSec || 0; // 0 = no timer
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState(null); // option index, or -1 when time ran out
  const [lives, setLives] = useState(LIVES);
  const [left, setLeft] = useState(perQ);
  const rounds = useRef([]);
  const t0 = useRef(Date.now());
  const qStart = useRef(Date.now());
  const answered = useRef(false);

  const q = questions[i];

  const finish = (list) => {
    const ok = list.filter((r) => r.correct).length;
    onFinish({
      score: list.reduce((s, r) => s + (r.points || 0), 0),
      accuracy: list.length ? (ok / list.length) * 100 : 0,
      timeMs: Date.now() - t0.current,
      level: ok,
      rounds: list.map(({ key, correct, timeMs }) => ({ key, correct, timeMs })),
    });
  };

  const resolve = (idx) => {
    if (answered.current || !q) return;
    answered.current = true;
    const correct = idx === q.answerIndex;
    const secsLeft = perQ ? Math.max(0, perQ - Math.floor((Date.now() - qStart.current) / 1000)) : 0;
    rounds.current.push({ key: q.topic, correct, timeMs: Date.now() - qStart.current, points: correct ? 15 + secsLeft : 0 });
    setPicked(idx);
    if (!correct) setLives((l) => l - 1);
  };

  // per-question countdown
  useEffect(() => {
    if (!q || !perQ) return;
    answered.current = false;
    qStart.current = Date.now();
    setLeft(perQ);
    const id = setInterval(() => {
      const remain = Math.max(0, perQ - Math.floor((Date.now() - qStart.current) / 1000));
      setLeft(remain);
      if (remain <= 0) {
        clearInterval(id);
        resolve(-1);
      }
    }, 250);
    return () => clearInterval(id);
    // eslint-disable-next-line
  }, [i, perQ, questions.length]);

  useEffect(() => {
    if (q && !perQ) {
      answered.current = false;
      qStart.current = Date.now();
    }
  }, [i, q, perQ]);

  if (loading) return <p className="gm-muted">Loading questions…</p>;
  if (error) return <p className="gm-err">{error}</p>;
  if (!questions.length) return <p className="gm-muted">No interview questions yet. Ask your faculty to add some.</p>;

  const next = () => {
    if (lives <= 0 || i + 1 >= questions.length) return finish(rounds.current);
    setI(i + 1);
    setPicked(null);
  };

  return (
    <div className="gm-play">
      {perQ > 0 && (
        <div className="gm-timerbar">
          <div style={{ width: `${(left / perQ) * 100}%` }} className={left <= 5 ? "low" : ""} />
        </div>
      )}
      <div className="gm-bar">
        <span>Question {i + 1} / {questions.length}</span>
        <span className="gm-lives">{"❤️".repeat(Math.max(0, lives))}{"🖤".repeat(LIVES - Math.max(0, lives))}</span>
        {perQ > 0 && <span>⏱ {left}s</span>}
      </div>
      <span className="gm-tag">{q.topic}</span>
      <h3 className="gm-q">{q.question}</h3>
      <div className="gm-opts">
        {q.options.map((o, idx) => (
          <button
            key={idx}
            className={`gm-opt ${picked !== null && idx === q.answerIndex ? "ok" : ""} ${picked === idx && idx !== q.answerIndex ? "bad" : ""}`}
            onClick={() => resolve(idx)}
            disabled={picked !== null}
          >
            {o}
          </button>
        ))}
      </div>
      {picked !== null && (
        <div className="gm-explain">
          <b>{picked === -1 ? "⏰ Time's up." : picked === q.answerIndex ? "✅ Correct." : "❌ Not quite."}</b>{" "}
          {q.explanation}
          <div><button className="gm-btn gm-btn--primary" onClick={next}>{lives <= 0 || i + 1 >= questions.length ? "See result" : "Next →"}</button></div>
        </div>
      )}
    </div>
  );
}
