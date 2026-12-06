import { useState, useRef, useMemo } from "react";
import { shuffle } from "./gameUtils";

const ROUNDS = 8;

const BANK = [
  { t: "loops", code: "let s = 0;\nfor (let i = 1; i <= 4; i++) s += i;\nconsole.log(s);", ans: "10", o: ["10", "8", "9", "15"] },
  { t: "loops", code: "let c = 0;\nfor (let i = 0; i < 10; i += 3) c++;\nconsole.log(c);", ans: "4", o: ["3", "4", "5", "10"] },
  { t: "loops", code: "let i = 0;\nwhile (i < 3) { i++; }\nconsole.log(i);", ans: "3", o: ["2", "3", "4", "0"] },
  { t: "arrays", code: "const a = [1, 2, 3];\na.push(4);\na.shift();\nconsole.log(a.length);", ans: "3", o: ["2", "3", "4", "5"] },
  { t: "arrays", code: 'console.log([1, 2, 3].map(x => x * 2).join("-"));', ans: "2-4-6", o: ["2-4-6", "1-2-3", "246", "2,4,6"] },
  { t: "references", code: "let a = [1, 2, 3];\nlet b = a;\nb.push(4);\nconsole.log(a.length);", ans: "4", o: ["3", "4", "undefined", "Error"] },
  { t: "types", code: 'console.log("5" + 3);', ans: "53", o: ["8", "53", "35", "NaN"] },
  { t: "types", code: 'console.log("5" - 3);', ans: "2", o: ["2", "53", "8", "NaN"] },
  { t: "types", code: "console.log(typeof null);", ans: "object", o: ["null", "undefined", "object", "number"] },
  { t: "types", code: 'console.log(Boolean("0"), Boolean(0));', ans: "true false", o: ["true false", "false false", "true true", "false true"] },
  { t: "types", code: 'console.log(parseInt("42px") + 1);', ans: "43", o: ["43", "NaN", "421", "42"] },
  { t: "recursion", code: "function f(n) { return n <= 1 ? 1 : n * f(n - 1); }\nconsole.log(f(4));", ans: "24", o: ["10", "16", "24", "12"] },
  { t: "recursion", code: "function g(n) { return n == 0 ? 0 : n + g(n - 1); }\nconsole.log(g(3));", ans: "6", o: ["3", "5", "6", "9"] },
  { t: "operators", code: "console.log(7 % 3, 2 ** 3);", ans: "1 8", o: ["1 8", "2 6", "1 6", "2 8"] },
  { t: "operators", code: "console.log(0.1 + 0.2 === 0.3);", ans: "false", o: ["true", "false", "undefined", "Error"] },
  { t: "scope", code: "var x = 1;\n{ var x = 2; }\nconsole.log(x);", ans: "2", o: ["1", "2", "undefined", "Error"] },
  { t: "scope", code: "let y = 1;\n{ let y = 2; }\nconsole.log(y);", ans: "1", o: ["1", "2", "undefined", "Error"] },
];

export default function CodeOutputGame({ onFinish }) {
  const qs = useMemo(() => shuffle(BANK).slice(0, ROUNDS).map((q) => ({ ...q, o: shuffle(q.o) })), []);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState(null);
  const [rounds, setRounds] = useState([]);
  const start = useRef(Date.now());
  const total = useRef(Date.now());
  const q = qs[i];

  const answer = (o) => {
    if (picked !== null) return;
    const next = [...rounds, { key: q.t, correct: o === q.ans, timeMs: Date.now() - start.current }];
    setPicked(o);
    setRounds(next);
    setTimeout(() => {
      if (i + 1 >= ROUNDS) {
        const ok = next.filter((x) => x.correct).length;
        onFinish({ score: ok * 12, accuracy: (ok / ROUNDS) * 100, timeMs: Date.now() - total.current, level: ok, rounds: next });
      } else {
        setI(i + 1);
        setPicked(null);
        start.current = Date.now();
      }
    }, 1000);
  };

  return (
    <div className="gm-play">
      <div className="gm-bar">
        <span>Question {i + 1} / {ROUNDS}</span>
        <span className="gm-tag">{q.t}</span>
      </div>
      <h3 className="gm-q">What does this print?</h3>
      <pre className="gm-code">{q.code}</pre>
      <div className="gm-opts">
        {q.o.map((o) => (
          <button
            key={o}
            className={`gm-opt gm-opt--mono ${picked !== null && o === q.ans ? "ok" : ""} ${picked === o && o !== q.ans ? "bad" : ""}`}
            onClick={() => answer(o)}
            disabled={picked !== null}
          >
            {o}
          </button>
        ))}
      </div>
    </div>
  );
}
