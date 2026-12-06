import { useState, useEffect, useRef } from "react";
import { rand, shuffle } from "./gameUtils";

const ROUNDS = 10;
const LIMIT = 20; // seconds per question

const make = () => {
  const kinds = ["arithmetic", "geometric", "square", "fibonacci", "alternating"];
  const kind = kinds[rand(0, kinds.length - 1)];
  let seq = [];
  let ans = 0;
  let hint = "";
  if (kind === "arithmetic") {
    const a = rand(2, 20), d = rand(2, 9);
    seq = [0, 1, 2, 3, 4].map((i) => a + i * d);
    ans = a + 5 * d;
    hint = `Add ${d} each time`;
  } else if (kind === "geometric") {
    const a = rand(1, 4), r = rand(2, 3);
    seq = [0, 1, 2, 3, 4].map((i) => a * r ** i);
    ans = a * r ** 5;
    hint = `Multiply by ${r} each time`;
  } else if (kind === "square") {
    const k = rand(1, 8);
    seq = [0, 1, 2, 3, 4].map((i) => (k + i) ** 2);
    ans = (k + 5) ** 2;
    hint = "Consecutive square numbers";
  } else if (kind === "fibonacci") {
    const a = rand(1, 5), b = rand(1, 5);
    seq = [a, b];
    while (seq.length < 6) seq.push(seq[seq.length - 1] + seq[seq.length - 2]);
    ans = seq.pop();
    hint = "Each term is the sum of the previous two";
  } else {
    const x = rand(3, 9), y = rand(1, 5), a = rand(5, 20);
    seq = [a];
    for (let i = 1; i < 6; i++) seq.push(seq[i - 1] + (i % 2 ? x : -y));
    ans = seq.pop();
    hint = `Alternately +${x} and -${y}`;
  }
  const opts = new Set([ans]);
  while (opts.size < 4) {
    const off = rand(1, 9) * (Math.random() > 0.5 ? 1 : -1);
    if (ans + off > 0) opts.add(ans + off);
  }
  return { kind, seq, ans, hint, options: shuffle([...opts]) };
};

export default function SequenceGame({ onFinish }) {
  const [i, setI] = useState(0);
  const [q, setQ] = useState(make);
  const [picked, setPicked] = useState(null);
  const [left, setLeft] = useState(LIMIT);
  const [rounds, setRounds] = useState([]);
  const start = useRef(Date.now());
  const total = useRef(Date.now());

  useEffect(() => {
    if (picked !== null) return;
    const t = setInterval(() => setLeft((l) => (l > 0 ? l - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, [i, picked]);

  useEffect(() => {
    if (left === 0 && picked === null) answer(-1); // time is up
    // eslint-disable-next-line
  }, [left]);

  const answer = (opt) => {
    if (picked !== null) return;
    const correct = opt === q.ans;
    const r = { key: q.kind, correct, timeMs: Date.now() - start.current };
    setPicked(opt);
    const next = [...rounds, r];
    setRounds(next);
    setTimeout(() => {
      if (i + 1 >= ROUNDS) {
        const ok = next.filter((x) => x.correct).length;
        onFinish({
          score: ok * 10,
          accuracy: (ok / ROUNDS) * 100,
          timeMs: Date.now() - total.current,
          level: ok,
          rounds: next,
        });
      } else {
        setI(i + 1);
        setQ(make());
        setPicked(null);
        setLeft(LIMIT);
        start.current = Date.now();
      }
    }, 900);
  };

  return (
    <div className="gm-play">
      <div className="gm-bar">
        <span>Question {i + 1} / {ROUNDS}</span>
        <span className={left <= 5 ? "gm-low" : ""}>⏱ {left}s</span>
      </div>
      <h3 className="gm-q">What comes next?</h3>
      <div className="gm-seq">
        {q.seq.map((n, k) => (
          <span key={k} className="gm-num">{n}</span>
        ))}
        <span className="gm-num gm-num--q">?</span>
      </div>
      <div className="gm-opts">
        {q.options.map((o) => (
          <button
            key={o}
            className={`gm-opt ${picked !== null && o === q.ans ? "ok" : ""} ${picked === o && o !== q.ans ? "bad" : ""}`}
            onClick={() => answer(o)}
            disabled={picked !== null}
          >
            {o}
          </button>
        ))}
      </div>
      {picked !== null && <p className="gm-hint">💡 {q.hint}</p>}
    </div>
  );
}
