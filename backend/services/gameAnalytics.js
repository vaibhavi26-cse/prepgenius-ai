// Turns raw game plays into skill scores, weak areas and plain-language insights.
// Pure statistics (mean, standard deviation, linear-regression slope) - no black box.

export const GAME_NAMES = {
  sequence: "Number Sequence",
  memory: "Memory Grid",
  gates: "Logic Gates",
  code: "Code Output",
  aptitude: "Aptitude Blitz",
  quickfire: "Interview Quickfire",
  debug: "Debug the Bug",
};
const SKILL_OF = {
  sequence: "Pattern recognition",
  memory: "Working memory",
  gates: "Logical reasoning",
  code: "Code comprehension",
  aptitude: "Quantitative aptitude",
  quickfire: "Technical knowledge",
  debug: "Debugging",
};
const TARGET_MS = { sequence: 12000, gates: 6000, code: 25000, aptitude: 15000, quickfire: 10000, debug: 30000 }; // "good" time per round

const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
const std = (a) => {
  if (a.length < 2) return 0;
  const m = mean(a);
  return Math.sqrt(mean(a.map((x) => (x - m) ** 2)));
};
// slope of the best-fit line through the points (change per play)
const slope = (ys) => {
  const n = ys.length;
  if (n < 3) return 0;
  const mx = (n - 1) / 2;
  const my = mean(ys);
  let num = 0;
  let den = 0;
  ys.forEach((y, i) => {
    num += (i - mx) * (y - my);
    den += (i - mx) ** 2;
  });
  return den ? num / den : 0;
};
const clamp = (v) => Math.max(0, Math.min(100, v));
const round = (v) => Math.round(v);

export const analyzeAttempts = (attempts) => {
  const out = {
    totalPlays: attempts.length,
    skills: [],
    overall: null,
    perGame: [],
    weakAreas: [],
    insights: [],
    recent: [],
  };
  if (!attempts.length) {
    out.insights.push("Play any game to start building your skill profile.");
    return out;
  }

  const games = ["sequence", "memory", "gates", "code", "aptitude", "quickfire", "debug"];

  // ---- per-game summary + trend ----
  games.forEach((g) => {
    const list = attempts.filter((a) => a.game === g);
    const acc = list.map((a) => a.accuracy);
    const sl = slope(acc);
    out.perGame.push({
      game: g,
      name: GAME_NAMES[g],
      plays: list.length,
      best: list.length ? Math.max(...list.map((a) => a.score)) : 0,
      avgAccuracy: list.length ? round(mean(acc)) : 0,
      trend: list.length < 3 ? "new" : sl > 1.5 ? "improving" : sl < -1.5 ? "declining" : "steady",
    });
  });

  // ---- skills (0-100) ----
  const recentAcc = (g) => {
    const l = attempts.filter((a) => a.game === g).slice(-5);
    return l.length ? round(mean(l.map((a) => a.accuracy))) : null;
  };
  games.forEach((g) => {
    const v = recentAcc(g);
    if (v !== null) out.skills.push({ key: g, label: SKILL_OF[g], value: v });
  });

  // speed: how close the average round time is to a "good" target
  const roundsAll = attempts.flatMap((a) => a.rounds.map((r) => ({ ...r, game: a.game })));
  const speedParts = Object.keys(TARGET_MS)
    .map((g) => {
      const t = roundsAll.filter((r) => r.game === g && r.timeMs > 0).map((r) => r.timeMs);
      return t.length ? clamp((100 * TARGET_MS[g]) / mean(t)) : null;
    })
    .filter((x) => x !== null);
  if (speedParts.length) out.skills.push({ key: "speed", label: "Speed", value: round(mean(speedParts)) });

  // consistency: low spread in recent accuracy = steady performer
  const lastAcc = attempts.slice(-10).map((a) => a.accuracy);
  if (lastAcc.length >= 3) {
    out.skills.push({ key: "consistency", label: "Consistency", value: round(clamp(100 - std(lastAcc) * 2)) });
  }
  out.overall = out.skills.length ? round(mean(out.skills.map((s) => s.value))) : null;

  // ---- weak areas: categories with low accuracy (needs >= 3 rounds) ----
  const groups = {};
  roundsAll.forEach((r) => {
    if (!r.key || r.game === "memory") return;
    const id = `${r.game}|${r.key}`;
    groups[id] = groups[id] || { game: r.game, key: r.key, n: 0, ok: 0 };
    groups[id].n += 1;
    if (r.correct) groups[id].ok += 1;
  });
  const cats = Object.values(groups).map((g) => ({
    game: g.game,
    gameName: GAME_NAMES[g.game],
    key: g.key,
    attempts: g.n,
    accuracy: round((100 * g.ok) / g.n),
  }));
  out.weakAreas = cats
    .filter((c) => c.attempts >= 3 && c.accuracy < 65)
    .sort((a, b) => a.accuracy - b.accuracy)
    .slice(0, 5);
  const strong = cats
    .filter((c) => c.attempts >= 3 && c.accuracy >= 85)
    .sort((a, b) => b.accuracy - a.accuracy)[0];

  // ---- insights in plain language ----
  const timed = roundsAll.filter((r) => r.timeMs > 0 && r.game !== "memory");
  const right = timed.filter((r) => r.correct).map((r) => r.timeMs);
  const wrong = timed.filter((r) => !r.correct).map((r) => r.timeMs);
  if (right.length >= 3 && wrong.length >= 3) {
    if (mean(wrong) < mean(right) * 0.8) {
      out.insights.push("You tend to rush: your wrong answers are noticeably faster than your correct ones. Slow down a little.");
    } else if (mean(wrong) > mean(right) * 1.2) {
      out.insights.push("Your wrong answers take longer than your correct ones, which suggests you second-guess on harder items. Trust your first logic step.");
    } else {
      out.insights.push("Your speed is balanced between correct and wrong answers, so mistakes come from gaps in knowledge, not rushing.");
    }
  }
  out.perGame.forEach((p) => {
    if (p.trend === "improving") out.insights.push(`${p.name}: your accuracy is trending up. Keep going.`);
    if (p.trend === "declining") out.insights.push(`${p.name}: your accuracy is trending down over recent plays. Take a break and revisit the basics.`);
  });
  if (out.weakAreas[0]) {
    const w = out.weakAreas[0];
    out.insights.push(`Weakest area: ${w.key} in ${w.gameName} (${w.accuracy}% over ${w.attempts} rounds).`);
  }
  if (strong) out.insights.push(`Strongest area: ${strong.key} in ${strong.gameName} (${strong.accuracy}%).`);
  if (out.skills.length < 5) out.insights.push("Play more of the games to unlock your full skill profile.");

  out.recent = attempts
    .slice(-8)
    .reverse()
    .map((a) => ({ game: a.game, name: GAME_NAMES[a.game], score: a.score, accuracy: a.accuracy, at: a.createdAt }));
  return out;
};
