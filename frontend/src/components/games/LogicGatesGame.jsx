import { useState, useRef } from "react";
import { rand } from "./gameUtils";

const ROUNDS = 10;
const GATES = {
  AND: (a, b) => a & b,
  OR: (a, b) => a | b,
  XOR: (a, b) => a ^ b,
  NAND: (a, b) => 1 - (a & b),
  NOR: (a, b) => 1 - (a | b),
  XNOR: (a, b) => 1 - (a ^ b),
};
const NAMES = Object.keys(GATES);

const make = (i) => {
  const a = rand(0, 1), b = rand(0, 1);
  if (i < 6) {
    const g = NAMES[rand(0, NAMES.length - 1)];
    return { key: g, text: `${a}  ${g}  ${b}`, ans: GATES[g](a, b), explain: `${g}(${a}, ${b}) = ${GATES[g](a, b)}` };
  }
  const c = rand(0, 1);
  const g1 = NAMES[rand(0, NAMES.length - 1)];
  const g2 = NAMES[rand(0, NAMES.length - 1)];
  const mid = GATES[g1](a, b);
  const ans = GATES[g2](mid, c);
  return {
    key: "compound",
    text: `(${a} ${g1} ${b})  ${g2}  ${c}`,
    ans,
    explain: `${g1}(${a},${b}) = ${mid}, then ${g2}(${mid}, ${c}) = ${ans}`,
  };
};

export default function LogicGatesGame({ onFinish }) {
  const [i, setI] = useState(0);
  const [q, setQ] = useState(() => make(0));
  const [picked, setPicked] = useState(null);
  const [rounds, setRounds] = useState([]);
  const start = useRef(Date.now());
  const total = useRef(Date.now());

  const answer = (v) => {
    if (picked !== null) return;
    const correct = v === q.ans;
    const next = [...rounds, { key: q.key, correct, timeMs: Date.now() - start.current }];
    setPicked(v);
    setRounds(next);
    setTimeout(() => {
      if (i + 1 >= ROUNDS) {
        const ok = next.filter((x) => x.correct).length;
        onFinish({ score: ok * 10, accuracy: (ok / ROUNDS) * 100, timeMs: Date.now() - total.current, level: ok, rounds: next });
      } else {
        setI(i + 1);
        setQ(make(i + 1));
        setPicked(null);
        start.current = Date.now();
      }
    }, 1100);
  };

  return (
    <div className="gm-play">
      <div className="gm-bar">
        <span>Question {i + 1} / {ROUNDS}</span>
        <span>{i < 6 ? "Single gate" : "Compound gate"}</span>
      </div>
      <h3 className="gm-q">What is the output?</h3>
      <div className="gm-expr">{q.text}</div>
      <div className="gm-opts gm-opts--two">
        {[0, 1].map((v) => (
          <button
            key={v}
            className={`gm-opt ${picked !== null && v === q.ans ? "ok" : ""} ${picked === v && v !== q.ans ? "bad" : ""}`}
            onClick={() => answer(v)}
            disabled={picked !== null}
          >
            {v}
          </button>
        ))}
      </div>
      {picked !== null && <p className="gm-hint">💡 {q.explain}</p>}
    </div>
  );
}
