import { useState, useEffect, useCallback } from "react";
import MainLayout from "../layouts/MainLayout";
import { submitGameAttempt, getGameInsights, getGameConfig } from "../services/api";
import SequenceGame from "../components/games/SequenceGame";
import MemoryGame from "../components/games/MemoryGame";
import LogicGatesGame from "../components/games/LogicGatesGame";
import CodeOutputGame from "../components/games/CodeOutputGame";
import AptitudeBlitzGame from "../components/games/AptitudeBlitzGame";
import QuickfireGame from "../components/games/QuickfireGame";
import DebugGame from "../components/games/DebugGame";
import "../styles/games.css";

const GAMES = [
  { id: "sequence", icon: "🔢", name: "Number Sequence", skill: "Pattern recognition", blurb: "Spot the rule and predict the next number. 10 rounds, 20 s each.", Comp: SequenceGame },
  { id: "memory", icon: "🧠", name: "Memory Grid", skill: "Working memory", blurb: "Memorise lit cells, then recall them. Gets harder every level.", Comp: MemoryGame },
  { id: "gates", icon: "🔌", name: "Logic Gates", skill: "Logical reasoning", blurb: "AND, OR, XOR, NAND and more. Solve single and compound gates.", Comp: LogicGatesGame },
  { id: "code", icon: "💻", name: "Code Output", skill: "Code comprehension", blurb: "Read a short snippet and predict what it prints.", Comp: CodeOutputGame },
  { id: "aptitude", icon: "⚡", name: "Aptitude Blitz", skill: "Quantitative aptitude", blurb: "Beat the clock on placement-style aptitude questions. Streaks give combo points.", Comp: AptitudeBlitzGame, managed: true },
  { id: "quickfire", icon: "🎯", name: "Interview Quickfire", skill: "Technical knowledge", blurb: "DSA, OOPS, DBMS, OS and CN rapid-fire. 3 lives, a timer on every question.", Comp: QuickfireGame, managed: true },
  { id: "debug", icon: "🐞", name: "Debug the Bug", skill: "Debugging", blurb: "Spot what is wrong in a short code snippet, like in a coding round.", Comp: DebugGame, managed: true },
];
const TREND = { improving: "📈 Improving", declining: "📉 Declining", steady: "➖ Steady", new: "✨ New" };
const grade = (a) => (a >= 85 ? "Excellent" : a >= 65 ? "Good" : a >= 40 ? "Keep practising" : "Needs work");

export default function GamesPage() {
  const [active, setActive] = useState(null);
  const [result, setResult] = useState(null);
  const [saving, setSaving] = useState(false);
  const [data, setData] = useState(null);
  const [run, setRun] = useState(0);
  const [config, setConfig] = useState({});

  const loadInsights = useCallback(async () => {
    try {
      const res = await getGameInsights();
      setData(res.data);
    } catch (e) {
      console.error("game insights:", e);
    }
  }, []);

  useEffect(() => {
    loadInsights();
    getGameConfig().then((r) => setConfig(r.data.config || {})).catch(() => {});
  }, [loadInsights]);

  const finish = async (payload) => {
    setResult({ ...payload, game: active });
    setSaving(true);
    try {
      await submitGameAttempt({ game: active, ...payload });
      await loadInsights();
    } catch (e) {
      console.error("save game:", e);
    } finally {
      setSaving(false);
    }
  };

  const meta = (id) => data?.perGame?.find((p) => p.game === id);
  const current = GAMES.find((g) => g.id === active);

  const back = () => {
    setActive(null);
    setResult(null);
  };

  return (
    <MainLayout>
      <div className="gm">
        {!active ? (
          <>
            <div className="gm-head">
              <h1>Brain Games</h1>
              <p>Quick games that build logic and coding skills. Every play is analysed to find your patterns.</p>
            </div>

            <div className="gm-cards">
              {GAMES.map((g) => {
                const m = meta(g.id);
                const cfg = config[g.id];
                const off = g.managed && cfg && (!cfg.enabled || cfg.available === 0);
                return (
                  <div key={g.id} className={`gm-card ${off ? "gm-card--off" : ""}`}>
                    <div className="gm-card__icon">{g.icon}</div>
                    <h3>{g.name}</h3>
                    <span className="gm-skill">{g.skill}</span>
                    <p>{g.blurb}</p>
                    <div className="gm-card__stats">
                      <span>🏆 Best <b>{m?.best || 0}</b></span>
                      <span>🎮 <b>{m?.plays || 0}</b> plays</span>
                      <span>{TREND[m?.trend || "new"]}</span>
                    </div>
                    {g.managed && cfg && <small className="gm-muted">{cfg.enabled ? `${cfg.available} questions in the bank` : "Switched off by faculty"}</small>}
                    <button className="gm-btn gm-btn--primary" disabled={off} onClick={() => { setActive(g.id); setResult(null); setRun((r) => r + 1); }}>
                      {off ? "Not available" : "▶ Play"}
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="gm-panels">
              <section className="gm-panel">
                <div className="gm-panel__head">
                  <h2>Your skill profile</h2>
                  {data?.overall != null && <span className="gm-overall">{data.overall}<small>/100</small></span>}
                </div>
                {!data || data.skills.length === 0 ? (
                  <p className="gm-muted">Play a game to see your skills here.</p>
                ) : (
                  data.skills.map((s) => (
                    <div key={s.key} className="gm-skillRow">
                      <div className="gm-skillRow__top"><span>{s.label}</span><b>{s.value}</b></div>
                      <div className="gm-track"><div className="gm-fill" style={{ width: `${s.value}%` }} /></div>
                    </div>
                  ))
                )}
              </section>

              <section className="gm-panel">
                <h2>Pattern analysis</h2>
                {!data || data.insights.length === 0 ? (
                  <p className="gm-muted">Insights appear after your first game.</p>
                ) : (
                  <ul className="gm-insights">
                    {data.insights.map((t, i) => (<li key={i}>{t}</li>))}
                  </ul>
                )}
                {data?.weakAreas?.length > 0 && (
                  <>
                    <h4>Focus on</h4>
                    <div className="gm-weak">
                      {data.weakAreas.map((w) => (
                        <span key={w.game + w.key} className="gm-weakChip">
                          {w.key} <small>{w.accuracy}%</small>
                        </span>
                      ))}
                    </div>
                  </>
                )}
              </section>
            </div>

            {data?.recent?.length > 0 && (
              <section className="gm-panel gm-recent">
                <h2>Recent plays</h2>
                {data.recent.map((r, i) => (
                  <div key={i} className="gm-recentRow">
                    <span>{r.name}</span>
                    <span>{Math.round(r.accuracy)}% accuracy</span>
                    <b>{r.score} pts</b>
                    <small>{new Date(r.at).toLocaleDateString()}</small>
                  </div>
                ))}
              </section>
            )}
          </>
        ) : (
          <div className="gm-stage">
            <button className="gm-back" onClick={back}>← All games</button>
            <h2 className="gm-stage__title">{current.icon} {current.name}</h2>
            {!result ? (
              <current.Comp key={run} onFinish={finish} />
            ) : (
              <div className="gm-result">
                <div className="gm-result__score">{result.score}</div>
                <p className="gm-result__label">points · {grade(result.accuracy)}</p>
                <div className="gm-result__stats">
                  <div><b>{Math.round(result.accuracy)}%</b><small>Accuracy</small></div>
                  <div><b>{Math.round(result.timeMs / 1000)}s</b><small>Total time</small></div>
                  <div><b>{result.rounds.filter((r) => r.correct).length}/{result.rounds.length}</b><small>Correct rounds</small></div>
                </div>
                <p className="gm-muted">{saving ? "Saving your result…" : "Result saved. Your skill profile is updated."}</p>
                <div className="gm-result__btns">
                  <button className="gm-btn gm-btn--primary" onClick={() => { setResult(null); setRun((r) => r + 1); }}>Play again</button>
                  <button className="gm-btn" onClick={back}>Back to games</button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </MainLayout>
  );
}
