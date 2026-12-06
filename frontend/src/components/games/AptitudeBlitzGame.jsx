import { useState, useEffect, useRef } from "react";
import useQuestions from "./useQuestions";

// Answer as many aptitude questions as you can before the clock runs out. Streaks give bonus points.
export default function AptitudeBlitzGame({ onFinish }) {
  const { loading, error, questions, settings } = useQuestions("aptitude");
  const limit = settings?.timeLimitSec || 60;
  const [i, setI] = useState(0);
  const [left, setLeft] = useState(null);
  const [picked, setPicked] = useState(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const rounds = useRef([]);
  const t0 = useRef(Date.now());
  const qStart = useRef(Date.now());
  const done = useRef(false);

  const finish = () => {
    if (done.current) return;
    done.current = true;
    const r = rounds.current;
    const ok = r.filter((x) => x.correct).length;
    onFinish({
      score: r.reduce((s, x) => s + (x.points || 0), 0),
      accuracy: r.length ? (ok / r.length) * 100 : 0,
      timeMs: Date.now() - t0.current,
      level: ok,
      rounds: r.map(({ key, correct, timeMs }) => ({ key, correct, timeMs })),
    });
  };

  useEffect(() => {
    if (loading || error || !questions.length) return;
    t0.current = Date.now();
    qStart.current = Date.now();
    setLeft(limit);
    const id = setInterval(() => {
      const remain = Math.max(0, limit - Math.floor((Date.now() - t0.current) / 1000));
      setLeft(remain);
      if (remain <= 0) {
        clearInterval(id);
        finish();
      }
    }, 250);
    return () => clearInterval(id);
    // eslint-disable-next-line
  }, [loading, error, questions.length]);

  if (loading) return <p className="gm-muted">Loading questions…</p>;
  if (error) return <p className="gm-err">{error}</p>;
  if (!questions.length) return <p className="gm-muted">No aptitude questions yet. Ask your faculty to add some.</p>;

  const q = questions[i];
  const mult = 1 + Math.min(2, Math.floor(streak / 3));

  const answer = (idx) => {
    if (picked !== null || done.current) return;
    const correct = idx === q.answerIndex;
    const pts = correct ? 10 * mult : 0;
    rounds.current.push({ key: q.topic, correct, timeMs: Date.now() - qStart.current, points: pts });
    setPicked(idx);
    setScore((s) => s + pts);
    setStreak((s) => (correct ? s + 1 : 0));
    setTimeout(() => {
      if (i + 1 >= questions.length) return finish();
      setI(i + 1);
      setPicked(null);
      qStart.current = Date.now();
    }, 650);
  };

  return (
    <div className="gm-play">
      <div className="gm-timerbar">
        <div style={{ width: `${((left ?? limit) / limit) * 100}%` }} className={left <= 10 ? "low" : ""} />
      </div>
      <div className="gm-bar">
        <span>⏱ {left ?? limit}s left</span>
        <span className="gm-combo">🔥 Combo x{mult}</span>
        <span>Score <b>{score}</b></span>
      </div>
      <span className="gm-tag">{q.topic}</span>
      <h3 className="gm-q">{q.question}</h3>
      <div className="gm-opts">
        {q.options.map((o, idx) => (
          <button
            key={idx}
            className={`gm-opt ${picked !== null && idx === q.answerIndex ? "ok" : ""} ${picked === idx && idx !== q.answerIndex ? "bad" : ""}`}
            onClick={() => answer(idx)}
            disabled={picked !== null}
          >
            {o}
          </button>
        ))}
      </div>
    </div>
  );
}
