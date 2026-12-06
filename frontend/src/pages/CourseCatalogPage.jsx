import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import MainLayout from "../layouts/MainLayout";
import { getCourseCatalog, enrollCourse, unenrollCourse } from "../services/api";
import "../styles/CourseCatalogPage.css";

const FILTERS = [
  { key: "all", label: "All" },
  { key: "enrolled", label: "My courses" },
  { key: "new", label: "Not joined" },
];

const CourseCatalogPage = () => {
  const navigate = useNavigate();
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [toast, setToast] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const res = await getCourseCatalog();
        setCourses(res.data.courses);
      } catch (err) {
        console.error("Failed to load courses:", err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2200);
  };

  const handleEnroll = async (course) => {
    setBusyId(course._id);
    try {
      await enrollCourse(course._id);
      setCourses((prev) =>
        prev.map((c) =>
          c._id === course._id ? { ...c, enrolled: true, studentCount: c.studentCount + 1 } : c
        )
      );
      showToast(`🎉 You joined ${course.title}!`);
    } catch {
      showToast("Could not enroll. Please try again.");
    } finally {
      setBusyId(null);
    }
  };

  const handleLeave = async (course) => {
    if (!window.confirm(`Leave ${course.title}? You can join again anytime.`)) return;
    setBusyId(course._id);
    try {
      await unenrollCourse(course._id);
      setCourses((prev) =>
        prev.map((c) =>
          c._id === course._id
            ? { ...c, enrolled: false, studentCount: Math.max(0, c.studentCount - 1) }
            : c
        )
      );
      showToast(`You left ${course.title}.`);
    } catch {
      showToast("Could not leave. Please try again.");
    } finally {
      setBusyId(null);
    }
  };

  const visible = courses.filter((c) => {
    if (filter === "enrolled" && !c.enrolled) return false;
    if (filter === "new" && c.enrolled) return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return c.title.toLowerCase().includes(q) || (c.description || "").toLowerCase().includes(q);
  });

  return (
    <MainLayout>
      <div className="catalogPage">
        <div className="catalogPage__header">
          <div>
            <h1 className="cc-title">Course Catalog</h1>
            <p className="cc-sub">Pick the courses you want. All free — enroll with one click.</p>
          </div>
          <input
            className="cc-search"
            placeholder="🔍  Search courses..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <div className="cc-filters">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              className={`cc-chip ${filter === f.key ? "cc-chip--active" : ""}`}
              onClick={() => setFilter(f.key)}
            >
              {f.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="cc-grid">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="cc-card cc-skeleton" />
            ))}
          </div>
        ) : visible.length === 0 ? (
          <div className="cc-empty">
            <span>🌱</span>
            <p>No courses here yet.</p>
          </div>
        ) : (
          <div className="cc-grid">
            {visible.map((c, i) => (
              <div
                key={c._id}
                className={`cc-card cc-card--${c.color}`}
                style={{ animationDelay: `${i * 40}ms` }}
              >
                <div className="cc-card__top">
                  <span className="cc-card__icon">{c.icon}</span>
                  {c.enrolled && <span className="cc-card__tag">✓ Enrolled</span>}
                </div>
                <h3 className="cc-card__title">{c.title}</h3>
                <p className="cc-card__desc">{c.description || "No description yet."}</p>
                <div className="cc-card__meta">👥 {c.studentCount} students</div>
                <div className="cc-card__actions">
                  {c.enrolled ? (
                    <>
                      <button
                        className="btnPrimary"
                        onClick={() => navigate("/learning", { state: { openCourse: course.slug }})}
                      >
                        Open course
                      </button>
                      <button
                        className="btnGhost"
                        disabled={busyId === c._id}
                        onClick={() => handleLeave(c)}
                      >
                        Leave
                      </button>
                    </>
                  ) : (
                    <button
                      className="btnPrimary"
                      disabled={busyId === c._id}
                      onClick={() => handleEnroll(c)}
                    >
                      {busyId === c._id ? "Joining..." : "Enroll — it's free"}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {toast && <div className="cc-toast">{toast}</div>}
    </MainLayout>
  );
};

export default CourseCatalogPage;