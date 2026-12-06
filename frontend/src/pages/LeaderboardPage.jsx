import { useState, useEffect } from "react";
import MainLayout from "../layouts/MainLayout";
import { getMyCourses, getLeaderboard } from "../services/api";
import "../styles/LeaderboardPage.css";

const HOW = {
  dsa: "10 points for every DSA problem you solve in the code editor.",
  challenges: "Every coding challenge you solve in the editor gives its points (usually 20).",
  games: "Your best score in each game, added together. Play every game and beat your own best to climb!",
  course: "5 points per lesson completed, up to 10 per quiz (your best score) and up to 20 per mock test (your best score).",
};
const MEDAL = ["🥇", "🥈", "🥉"];

export default function LeaderboardPage() {
  const [courses, setCourses] = useState([]);
  const [tab, setTab] = useState({ board: "dsa" });
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { getMyCourses().then((r) => setCourses(r.data.courses || [])).catch(() => {}); }, []);
  useEffect(() => {
    setLoading(true);
    getLeaderboard(tab.board, tab.slug).then((r) => setData(r.data)).catch(() => setData(null)).finally(() => setLoading(false));
  }, [tab]);

  const tabs = [{ board: "dsa", label: "💻 DSA practice" }, { board: "challenges", label: "🧩 Coding challenges" }, { board: "games", label: "🎮 Games" }, ...courses.map((c) => ({ board: "course", slug: c.slug, label: `📘 ${c.title}` }))];
  const active = (t) => t.board === tab.board && t.slug === tab.slug;
  const meInTop = data?.top?.some((r) => r.isMe);

  return (
    <MainLayout>
      <div className="lbPage">
        <h1>Leaderboard 🏆</h1>
        <p className="lbSub">See how you rank. Each board is separate, so you can shine in the area you love.</p>
        <div className="lbTabs">{tabs.map((t) => <button key={t.label} className={active(t) ? "on" : ""} onClick={() => setTab({ board: t.board, slug: t.slug })}>{t.label}</button>)}</div>
        <p className="lbHow">How points work: {HOW[tab.board]}</p>

        {loading ? <p className="lbEmpty">Loading…</p> : !data ? <p className="lbEmpty">Could not load this ranking. Please try again.</p> : (
          <div className="lbCard">
            {data.me && (
              <div className="lbMe">
                {data.me.points > 0 ? <>You are <b>#{data.me.rank}</b> of {data.total} students with <b>{data.me.points}</b> points. Keep going! 🚀</> : <>You have 0 points here yet. Solve or complete something to enter the ranking!</>}
              </div>
            )}
            {data.top.length === 0 ? <p className="lbEmpty">No students here yet. 🌟</p> : (
              <ol className="lbList">
                {data.top.map((r) => (
                  <li key={r.rank + r.name} className={r.isMe ? "me" : ""}>
                    <span className="lbRank">{(r.points > 0 && MEDAL[r.rank - 1]) || `#${r.rank}`}</span>
                    <span className="lbName">{r.name}{r.isMe && " (you)"}<small>{r.college}</small></span>
                    <span className="lbPts"><b>{r.points}</b> pts</span>
                  </li>
                ))}
              </ol>
            )}
            {data.me && data.me.points > 0 && !meInTop && <p className="lbOutside">…and you are at #{data.me.rank} with {data.me.points} points.</p>}
          </div>
        )}
      </div>
    </MainLayout>
  );
}
