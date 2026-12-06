import { useState, useEffect } from "react";
import MainLayout from "../layouts/MainLayout";
import { generateStudyPlan, getMyStudyPlan, toggleStudyWeek } from "../services/api";
import "../styles/StudyPlanPage.css";

const goals = ["Master DSA", "Learn Web Development", "Crack Placement"];
const durations = ["1 Month", "3 Months", "6 Months"];

export default function StudyPlanPage() {
  const [goal, setGoal] = useState("Learn Web Development");
  const [hours, setHours] = useState(4);
  const [duration, setDuration] = useState("6 Months");

  const [plan, setPlan] = useState(null);
  const [basedOn, setBasedOn] = useState(null);
  const [loadingPlan, setLoadingPlan] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchPlan = async () => {
      try {
        const res = await getMyStudyPlan();
        if (res.data.plan) {
          setPlan(res.data.plan);
      setBasedOn(res.data.basedOn || null);
          setGoal(res.data.plan.goal);
          setHours(res.data.plan.hoursPerDay);
          setDuration(res.data.plan.duration);
        }
      } catch (err) {
        // silent — just means no plan yet or fetch failed, generator still usable
      } finally {
        setLoadingPlan(false);
      }
    };
    fetchPlan();
  }, []);

  const handleGenerate = async () => {
    setError("");
    setGenerating(true);
    try {
      const res = await generateStudyPlan(goal, hours, duration);
      setPlan(res.data.plan);
    } catch (err) {
      const data = err?.response?.data;
      if (data?.quotaExceeded) {
        setError(data.message || "Daily AI usage limit reached. Please try again later.");
      } else {
        setError(data?.message || "Failed to generate your study plan. Please try again.");
      }
    } finally {
      setGenerating(false);
    }
  };

  const handleToggle = async (weekId) => {
    // Optimistic update
    const prevPlan = plan;
    setPlan((p) => ({
      ...p,
      weeks: p.weeks.map((w) => (w._id === weekId ? { ...w, completed: !w.completed } : w)),
    }));
    try {
      await toggleStudyWeek(weekId);
    } catch (err) {
      setPlan(prevPlan); // revert on failure
      setError("Failed to update progress. Please try again.");
    }
  };

  const totalWeeks = plan?.weeks?.length || 0;
  const completedWeeks = plan?.weeks?.filter((w) => w.completed).length || 0;
  const progress = totalWeeks > 0 ? Math.round((completedWeeks / totalWeeks) * 100) : 0;

  return (
    <MainLayout>
      <div className="studyPage">
        <div className="studyHeader">
          <h1 className="heading">AI Study Plan Generator</h1>
          <p className="text-secondary">Create your personalized roadmap ✨</p>
        </div>

        <div className="studyGrid">
          <div className="glassCard preferenceCard">
            <h2 className="studyPage__cardTitle">Preferences</h2>

            <div className="field">
              <label>Goal</label>
              <div className="goalContainer">
                {goals.map((item) => (
                  <button
                    key={item}
                    className={goal === item ? "goalChip activeGoal" : "goalChip"}
                    onClick={() => setGoal(item)}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            <div className="field">
              <label>Hours/day: {hours}</label>
              <input
                type="range"
                min="1"
                max="12"
                value={hours}
                onChange={(e) => setHours(Number(e.target.value))}
                className="slider"
              />
            </div>

            <div className="field">
              <label>Duration</label>
              <div className="durationRow">
                {durations.map((item) => (
                  <button
                    key={item}
                    className={duration === item ? "durationBtn activeDuration" : "durationBtn"}
                    onClick={() => setDuration(item)}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            {error && <p className="studyPage__error">{error}</p>}

            <button className="generateBtn" onClick={handleGenerate} disabled={generating}>
              {generating ? "Generating…" : "Generate Plan ✨"}
            </button>
          </div>

          <div className="glassCard progressCard">
            <h2 className="studyPage__cardTitle">Your Progress</h2>

            <div className="progressBar">
              <div className="progressFill" style={{ width: `${progress}%` }} />
            </div>
            <p className="studyPage__progressLabel">{progress}% Completed</p>

            {basedOn && (basedOn.weakTopics?.length > 0 || basedOn.courses?.length > 0) && (
              <p className="text-secondary" style={{ margin: "0 0 12px", fontSize: ".9rem" }}>
                ✨ Personalised from your activity
                {basedOn.courses?.length > 0 && <> · Courses: <b>{basedOn.courses.join(", ")}</b></>}
                {basedOn.weakTopics?.length > 0 && <> · Focus first on: <b>{basedOn.weakTopics.join(", ")}</b></>}
              </p>
            )}

            <div className="weekList">
              {loadingPlan && <p className="text-secondary">Loading your plan…</p>}

              {!loadingPlan && !plan && (
                <p className="text-secondary">
                  No plan yet — set your preferences and generate one to get started.
                </p>
              )}

              {!loadingPlan &&
                plan?.weeks?.map((item) => (
                  <div key={item._id} className={item.completed ? "weekCard done" : "weekCard"}>
                    <label className="customCheckbox">
                      <input
                        type="checkbox"
                        checked={item.completed}
                        onChange={() => handleToggle(item._id)}
                      />
                      <span className="customCheckbox__box" />
                    </label>
                    <div className="weekCard__text">
                      <h3>{item.week}</h3>
                      <p className="weekCard__topic">{item.topic}</p>
                      {item.focus && <p className="weekCard__focus">{item.focus}</p>}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}