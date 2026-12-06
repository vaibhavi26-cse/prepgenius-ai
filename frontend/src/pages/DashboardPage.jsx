import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import MainLayout from "../layouts/MainLayout";
import { useAuth } from "../context/AuthContext";
import {
  getDashboardOverview,
  getActivityStreak,
  getSubjectsSummary,
  getMyCourses,
  getGoals,
  createGoal,
  toggleGoal,
  deleteGoal,
  getWeakTopics,
  getReadiness,
  getGardenSummary,
} from "../services/api";
import {
  MdLocalFireDepartment,
  MdStars,
  MdSmartToy,
  MdChevronRight,
  MdMenuBook,
  MdWork,
  MdDescription,
  MdPlayArrow,
  MdCalendarMonth,
  MdCheck,
  MdDelete,
  MdAdd,
} from "react-icons/md";
import "../styles/DashboardPage.css";

const SUBJECT_LABELS = {
  dsa: "DSA",
  oops: "OOPS",
  dbms: "DBMS",
  os: "OS",
  cn: "CN",
  aptitude: "Aptitude",
  interview: "Interview Prep",
  webdev: "Web Development",
};
const timeAgo = (iso) => {
  if (!iso) return "";
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hr ago`;
  const days = Math.floor(hrs / 24);
  return `${days} day${days > 1 ? "s" : ""} ago`;
};

const useCountUp = (target, duration = 700) => {
  const [count, setCount] = useState(0);
  useEffect(() => {
    let start = 0;
    const isFloat = target % 1 !== 0;
    const step = target / (duration / 16);
    const timer = setInterval(() => {
      start += step;
      if (start >= target) {
        setCount(target);
        clearInterval(timer);
      } else
        setCount(isFloat ? Math.round(start * 10) / 10 : Math.floor(start));
    }, 16);
    return () => clearInterval(timer);
  }, [target, duration]);
  return count;
};

const ProgressRing = ({ percent, size = 64, stroke = 7 }) => {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - percent / 100);
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="rgba(255,255,255,0.08)"
        strokeWidth={stroke}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="url(#dashRingGrad)"
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        style={{ transition: "stroke-dashoffset 0.8s var(--ease-premium)" }}
      />
      <defs>
        <linearGradient id="dashRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#8B5CF6" />
          <stop offset="100%" stopColor="#3B82F6" />
        </linearGradient>
      </defs>
    </svg>
  );
};

const DashboardPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [overview, setOverview] = useState(null);

  const [streak, setStreak] = useState(0);
  const [subjects, setSubjects] = useState([]);
  const [myCourses, setMyCourses] = useState([]);
  const [weak, setWeak] = useState(null);
  const [ready, setReady] = useState(null);
  const [gardenInfo, setGardenInfo] = useState(null);
  const [loading, setLoading] = useState(true);

  const [goals, setGoals] = useState([]);
  const [newGoalText, setNewGoalText] = useState("");
  useEffect(() => {
    getGardenSummary()
      .then((r) => setGardenInfo(r.data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    Promise.allSettled([
      getDashboardOverview(),
      getActivityStreak(),
      getSubjectsSummary(),
      getMyCourses(),
    ]).then(([overviewRes, streakRes, subjectsRes, mineRes]) => {
      if (overviewRes.status === "fulfilled")
        setOverview(overviewRes.value.data);
      if (streakRes.status === "fulfilled")
        setStreak(streakRes.value.data.currentStreak);
      if (subjectsRes.status === "fulfilled")
        setSubjects(subjectsRes.value.data.summary);
      if (mineRes.status === "fulfilled")
        setMyCourses(mineRes.value.data.courses || []);
      setLoading(false);
    });

    getGoals()
      .then((res) => setGoals(res.data.goals))
      .catch((err) => console.error("Failed to load goals:", err));
  }, []);
  useEffect(() => {
    getWeakTopics()
      .then((res) => setWeak(res.data))
      .catch(() => setWeak({ available: false, topics: [] }));
  }, []);
  useEffect(() => {
    getReadiness()
      .then((r) => setReady(r.data))
      .catch(() => setReady({ available: false }));
  }, []);

  const animatedStreak = useCountUp(streak);
  const animatedProgress = useCountUp(overview?.overallProgressPercent || 0);
  const animatedPoints = useCountUp(user?.points || 0);

  const resume = overview?.resume;
  const progressMap = {};
  subjects.forEach((s) => {
    progressMap[s.subject] = s.progressPercent;
  });

  const handleAddGoal = async (e) => {
    e.preventDefault();
    if (!newGoalText.trim()) return;
    try {
      const res = await createGoal(newGoalText.trim());
      setGoals((prev) => [...prev, res.data.goal]);
      setNewGoalText("");
    } catch (err) {
      console.error("Failed to add goal:", err);
    }
  };

  const handleToggleGoal = async (id) => {
    setGoals((prev) =>
      prev.map((g) => (g._id === id ? { ...g, completed: !g.completed } : g)),
    );
    try {
      await toggleGoal(id);
    } catch (err) {
      console.error("Failed to toggle goal:", err);
    }
  };

  const handleDeleteGoal = async (id) => {
    const prev = goals;
    setGoals((g) => g.filter((goal) => goal._id !== id));
    try {
      await deleteGoal(id);
    } catch (err) {
      setGoals(prev);
      console.error("Failed to delete goal:", err);
    }
  };

  return (
    <MainLayout>
      <div className="dashboardPage">
        {/* ── STAT ROW ── */}
        <div className="statRow statRow--3col">
          <div className="statCard">
            <div className="statCard__icon statCard__icon--orange">
              <MdLocalFireDepartment />
            </div>
            <div className="statCard__body">
              <span className="statCard__label">Day Streak</span>
              <span className="statCard__value">{animatedStreak} days</span>
            </div>
          </div>

          <div className="statCard">
            <div className="statCard__ringWrap">
              <ProgressRing percent={overview?.overallProgressPercent || 0} />
              <span className="statCard__ringValue">{animatedProgress}%</span>
            </div>
            <div className="statCard__body">
              <span className="statCard__label">Overall Progress</span>
              <span className="statCard__value">{animatedProgress}%</span>
            </div>
          </div>

          <div className="statCard">
            <div className="statCard__icon statCard__icon--purple">
              <MdStars />
            </div>
            <div className="statCard__body">
              <span className="statCard__label">Learning Points</span>
              <span className="statCard__value">
                {animatedPoints.toLocaleString()}
              </span>
            </div>
          </div>
        </div>
        {gardenInfo?.due > 0 && (
          <div className="gdDashBanner">
            <span>
              <b>{gardenInfo.due}</b>{" "}
              {gardenInfo.due === 1 ? "topic needs" : "topics need"} revision
              today. Revise now before you forget!
            </span>
            <button
              className="lh-btnPrimary"
              onClick={() => navigate("/garden")}
            >
              Revise now
            </button>
          </div>
        )}

        {/* ── CONTINUE LEARNING (real data or empty state) ── */}
        <div className="infoCard continueCard">
          <div className="infoCard__header">
            <span className="infoCard__title">Continue Where You Left Off</span>
          </div>
          {loading ? (
            <p className="text-secondary">Loading…</p>
          ) : resume ? (
            <div className="continueBody">
              <div className="continueIcon">
                <MdMenuBook />
              </div>
              <div className="continueInfo">
                <div className="continueSubject">
                  {resume.courseTitle ||
                    SUBJECT_LABELS[resume.subject] ||
                    resume.subject}
                  {resume.module ? ` — ${resume.module}` : ""}
                </div>
                <div className="continueDesc">
                  {resume.title || "Pick up where you left off"}
                  {resume.visitedAt ? ` · ${timeAgo(resume.visitedAt)}` : ""}
                </div>
              </div>
              <button
                className="btnPrimary"
                onClick={() =>
                  navigate("/learning", {
                    state: {
                      openCourse: resume.subject,
                      contentId: resume.contentId,
                      type: resume.type,
                    },
                  })
                }
              >
                Resume <MdPlayArrow />
              </button>
            </div>
          ) : (
            <div className="continueBody">
              <div className="continueIcon">
                <MdMenuBook />
              </div>
              <div className="continueInfo">
                <div className="continueSubject">No activity yet</div>
                <div className="continueDesc">
                  Start a subject in Learning Hub to see it here.
                </div>
              </div>
              <button
                className="btnPrimary"
                onClick={() => navigate("/learning")}
              >
                Explore <MdPlayArrow />
              </button>
            </div>
          )}
        </div>

        {/* ── THREE COLUMN: GOALS + SUBJECT PROGRESS + QUICK ACTIONS ── */}
        <div className="infoRow infoRow--2col">
          <div className="infoCard">
            <div className="infoCard__header">
              <span className="infoCard__title">Today's Goals</span>
            </div>

            <form className="goalAddForm" onSubmit={handleAddGoal}>
              <input
                className="input"
                placeholder="Add a goal..."
                value={newGoalText}
                onChange={(e) => setNewGoalText(e.target.value)}
              />
              <button type="submit" className="goalAddBtn">
                <MdAdd />
              </button>
            </form>

            <div className="goalsList">
              {goals.length === 0 && (
                <p className="text-secondary">No goals yet — add one above.</p>
              )}
              {goals.map((g) => (
                <div key={g._id} className="goalRow">
                  <div
                    className={`goalCheckbox ${g.completed ? "checked" : ""}`}
                    onClick={() => handleToggleGoal(g._id)}
                  >
                    <MdCheck />
                  </div>
                  <span
                    className={`goalLabel ${g.completed ? "done" : ""}`}
                    onClick={() => handleToggleGoal(g._id)}
                  >
                    {g.text}
                  </span>
                  <button
                    className="goalDeleteBtn"
                    onClick={() => handleDeleteGoal(g._id)}
                  >
                    <MdDelete />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="infoCard">
            <div className="infoCard__header">
              <span className="infoCard__title">Subject Progress</span>
            </div>

            <div className="subjectList">
              {loading && <p className="text-secondary">Loading…</p>}
              {!loading && myCourses.length === 0 && (
                <>
                  <p className="text-secondary">
                    You haven't joined any course yet.
                  </p>
                  <button
                    className="btnPrimary"
                    onClick={() => navigate("/learning")}
                  >
                    Browse courses
                  </button>
                </>
              )}
              {!loading &&
                myCourses.map((c) => (
                  <div
                    key={c._id}
                    className="subjectRow"
                    onClick={() =>
                      navigate("/learning", { state: { openCourse: c.slug } })
                    }
                  >
                    <span className="subjectRow__name">{c.title}</span>
                    <div className="subjectRow__barTrack">
                      <div
                        className="subjectRow__barFill"
                        style={{ width: `${progressMap[c.slug] ?? 0}%` }}
                      />
                    </div>
                    <span className="subjectRow__pct">
                      {progressMap[c.slug] ?? 0}%
                    </span>
                  </div>
                ))}
            </div>
          </div>
        </div>
        {/* ── AI: WEAK TOPICS ── */}
        <div className="infoCard">
          <div className="infoCard__header">
            <span className="infoCard__title">Your Weak Topics</span>
            <span className="wtAiTag">✨ Just for you</span>
          </div>

          {weak === null ? (
            <p className="text-secondary">Checking how you are doing…</p>
          ) : !weak.available ? (
            <p className="text-secondary">
              Your personal tips are not ready right now. Please try again in a little while.
            </p>
          ) : weak.topics.length === 0 ? (
            <p className="text-secondary">
              Take a quiz or mock test in a course you have joined, and we will show the topics to work on here. 🎯
            </p>
          ) : (
            <div className="wtList">
              {weak.topics.slice(0, 5).map((t) => (
                <div key={t.topic} className="wtRow">
                  <span className={`wtBadge wtBadge--${t.level.toLowerCase()}`}>
                    {t.level === "Weak" ? "Needs practice" : t.level === "Average" ? "Getting better" : t.level}
                  </span>
                  <div className="wtInfo">
                    <div className="wtName">
                      {t.courseTitle} · {t.module}
                    </div>
                    <div className="wtMeta">
                      {t.accuracyPct}% accuracy · {t.attempts}{" "}
                      {t.attempts === 1 ? "attempt" : "attempts"}
                    </div>
                    <div className="wtBar">
                      <div
                        className="wtBarFill"
                        style={{
                          width: `${Math.round(t.weak_probability * 100)}%`,
                        }}
                      />
                    </div>
                    {t.suggestions?.length > 0 && (
                      <div className="wtSuggest">
                        <span className="wtSuggestLabel">Study next:</span>
                        {t.suggestions.map((s) => (
                          <button
                            key={s.id}
                            className="wtChip"
                            onClick={() =>
                              navigate("/learning", {
                                state: {
                                  openCourse: t.subject,
                                  contentId: s.id,
                                  type: s.type,
                                },
                              })
                            }
                          >
                            {s.type === "video" ? "🎬" : "📖"} {s.title}
                          </button>
                        ))}
                        
                      </div>
                    )}
                  </div>
                  <button
                    className="wtBtn"
                    onClick={() =>
                      navigate("/learning", {
                        state: { openCourse: t.subject },
                      })
                    }
                  >
                    Practice
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="glass-card">
          <div className="prHeader">
            <h3>Placement Readiness</h3>
            <span className="wtAiTag">✨ Just for you</span>
          </div>

          {!ready && <p className="prMuted">Getting your score ready…</p>}
          {ready && ready.available === false && (
            <p className="prMuted">
              Your readiness score is not ready right now. Please try again in a little while.
            </p>
          )}
          {ready && ready.available && ready.enrolled === false && (
            <p className="prMuted">
              Enroll in a course to see your readiness score.
            </p>
          )}

          {ready &&
            ready.available &&
            ready.enrolled !== false &&
            (() => {
              const score = ready.readiness;
              const color =
                score < 40 ? "#ef6c4d" : score < 70 ? "#f5a524" : "#34b36b";
              const C = 2 * Math.PI * 54;
              return (
                <div className="prBody">
                  <div className="prRingWrap">
                    <svg width="140" height="140" viewBox="0 0 140 140">
                      <circle
                        cx="70"
                        cy="70"
                        r="54"
                        fill="none"
                        stroke="#f0e6d6"
                        strokeWidth="12"
                      />
                      <circle
                        cx="70"
                        cy="70"
                        r="54"
                        fill="none"
                        stroke={color}
                        strokeWidth="12"
                        strokeLinecap="round"
                        strokeDasharray={C}
                        strokeDashoffset={C * (1 - score / 100)}
                        transform="rotate(-90 70 70)"
                        style={{ transition: "stroke-dashoffset .8s ease" }}
                      />
                    </svg>
                    <div className="prScore">
                      <b style={{ color }}>{Math.round(score)}</b>
                      <span>/ 100</span>
                    </div>
                  </div>

                  <div className="prInfo">
                    <span className="prBand" style={{ background: color }}>
                      {ready.band}
                    </span>
                    <div className="prStats">
                      <span>
                        📚 {Math.round(ready.features.progress_pct)}% progress
                      </span>
                      <span>
                        🎯 {Math.round(ready.features.quiz_accuracy)}% quiz
                      </span>
                      <span>📝 {ready.features.mocks_taken} mocks</span>
                      <span>🔥 {ready.features.streak_days}-day streak</span>
                    </div>
                    {ready.tips?.length > 0 && (
                      <ul className="prTips">
                        {ready.tips.map((t, i) => (
                          <li key={i}>{t}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              );
            })()}
        </div>
        {/* ── QUICK ACTIONS ── */}
        <div className="infoCard">
          <div className="infoCard__header">
            <span className="infoCard__title">Quick Actions</span>
          </div>
          <div className="quickActionsList">
            <div
              className="quickActionRow"
              onClick={() => navigate("/learning")}
            >
              <div
                className="taskIcon"
                style={{
                  background: "rgba(139,92,246,0.12)",
                  color: "var(--color-purple-light)",
                }}
              >
                <MdMenuBook />
              </div>
              <span className="quickActionLabel">Learning Hub</span>
              <MdChevronRight className="taskChevron" />
            </div>
            <div
              className="quickActionRow"
              onClick={() => navigate("/placement")}
            >
              <div
                className="taskIcon"
                style={{
                  background: "rgba(249,115,22,0.12)",
                  color: "#FB923C",
                }}
              >
                <MdWork />
              </div>
              <span className="quickActionLabel">Placement Hub</span>
              <MdChevronRight className="taskChevron" />
            </div>
            <div
              className="quickActionRow"
              onClick={() => navigate("/study-plan")}
            >
              <div
                className="taskIcon"
                style={{
                  background: "rgba(6,182,212,0.12)",
                  color: "var(--color-cyan-light)",
                }}
              >
                <MdCalendarMonth />
              </div>
              <span className="quickActionLabel">Study Plan</span>
              <MdChevronRight className="taskChevron" />
            </div>
            <div className="quickActionRow" onClick={() => navigate("/resume")}>
              <div
                className="taskIcon"
                style={{
                  background: "rgba(34,197,94,0.12)",
                  color: "var(--color-success-light)",
                }}
              >
                <MdDescription />
              </div>
              <span className="quickActionLabel">Resume Analyzer</span>
              <MdChevronRight className="taskChevron" />
            </div>
          </div>
        </div>

        {/* ── AI ASSISTANT LINK CARD ── */}
        <div className="infoCard aiRecCard">
          <div className="infoCard__header">
            <span className="infoCard__title">Need Help?</span>
          </div>
          <div className="aiRecBody">
            <div className="aiRecText">
              <p className="aiRecParagraph">
                Stuck on a concept or want a quick explanation? Ask the AI
                Assistant anytime.
              </p>
              <button
                className="aiRecAskBtn"
                onClick={() =>
                  window.dispatchEvent(new Event("open-ai-assistant"))
                }
              >
                Ask Now
              </button>
            </div>
            <div className="aiRecGlow">
              <span className="aiRecIcon">🐼</span>
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
};

export default DashboardPage;
