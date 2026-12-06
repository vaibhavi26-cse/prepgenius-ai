import { useState, useEffect, useRef } from "react";
import { rand } from "./gameUtils";

const SIZE = 16; // 4x4 grid
const MAX_LEVEL = 10;

const pickCells = (n) => {
  const s = new Set();
  while (s.size < n) s.add(rand(0, SIZE - 1));
  return [...s];
};

export default function MemoryGame({ onFinish }) {
  const [level, setLevel] = useState(3);
  const [target, setTarget] = useState(() => pickCells(3));
  const [phase, setPhase] = useState("show"); // show | recall | result
  const [chosen, setChosen] = useState([]);
  const [lives, setLives] = useState(3);
  const [flash, setFlash] = useState(null);
  const [rounds, setRounds] = useState([]);
  const began = useRef(Date.now());
  const total = useRef(Date.now());

  useEffect(() => {
    if (phase !== "show") return;
    const t = setTimeout(() => {
      setPhase("recall");
      began.current = Date.now();
    }, 1000 + level * 350);
    return () => clearTimeout(t);
  }, [phase, level, target]);

  const finish = (lastRounds, reached) => {
    const cleared = lastRounds.filter((r) => r.correct).length;
    onFinish({
      score: reached * 12,
      accuracy: (reached / (MAX_LEVEL - 2)) * 100,
      timeMs: Date.now() - total.current,
      level: reached,
      rounds: lastRounds.map((r) => ({ ...r, key: `L${r.key}` })),
      cleared,
    });
  };

  const nextLevel = (nl, newRounds) => {
    if (nl > MAX_LEVEL) return finish(newRounds, MAX_LEVEL - 2);
    setLevel(nl);
    setTarget(pickCells(nl));
    setChosen([]);
    setPhase("show");
  };

  const click = (cell) => {
    if (phase !== "recall" || chosen.includes(cell)) return;
    if (target.includes(cell)) {
      const nc = [...chosen, cell];
      setChosen(nc);
      if (nc.length === target.length) {
        const nr = [...rounds, { key: level, correct: true, timeMs: Date.now() - began.current }];
        setRounds(nr);
        setFlash("ok");
        setTimeout(() => {
          setFlash(null);
          nextLevel(level + 1, nr);
        }, 600);
      }
    } else {
      const nl = lives - 1;
      setLives(nl);
      setFlash("bad");
      const nr = [...rounds, { key: level, correct: false, timeMs: Date.now() - began.current }];
      setRounds(nr);
      setTimeout(() => {
        setFlash(null);
        if (nl <= 0) finish(nr, Math.max(0, level - 3));
        else {
          // retry the same level with a fresh pattern
          setTarget(pickCells(level));
          setChosen([]);
          setPhase("show");
        }
      }, 700);
    }
  };

  return (
    <div className="gm-play">
      <div className="gm-bar">
        <span>Level {level - 2} / {MAX_LEVEL - 2}</span>
        <span>{"❤️".repeat(lives)}{"🖤".repeat(3 - lives)}</span>
      </div>
      <h3 className="gm-q">
        {phase === "show" ? "Memorise the lit cells…" : `Tap the ${level} cells you saw`}
      </h3>
      <div className={`gm-grid ${flash ? `gm-grid--${flash}` : ""}`}>
        {Array.from({ length: SIZE }, (_, c) => {
          const lit = phase === "show" && target.includes(c);
          const right = phase === "recall" && chosen.includes(c);
          return (
            <button key={c} className={`gm-cell ${lit ? "lit" : ""} ${right ? "right" : ""}`} onClick={() => click(c)} />
          );
        })}
      </div>
    </div>
  );
}
