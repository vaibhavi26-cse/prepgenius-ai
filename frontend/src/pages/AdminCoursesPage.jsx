import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import MainLayout from "../layouts/AdminLayout";
import AdminTabs from "../components/admin/AdminTabs";
import {
  adminGetCourses,
  adminCreateCourse,
  adminUpdateCourse,
  adminDeleteCourse,
  adminGetCourseStudents,
  adminRemoveStudent,
  platformUsers,
} from "../services/api";
import { useAuth } from "../context/AuthContext";
import "../styles/AdminCoursesPage.css";

const ICONS = [
  "📘",
  "🧩",
  "💻",
  "🗄️",
  "⚙️",
  "🌐",
  "🧮",
  "🎯",
  "🤖",
  "📊",
  "🔐",
  "☁️",
];
const COLORS = [
  { key: "yellow", hex: "#FFC93C" },
  { key: "orange", hex: "#FF8A3D" },
  { key: "coral", hex: "#FF6B6B" },
  { key: "mint", hex: "#6BCB9B" },
  { key: "sky", hex: "#5AB0FF" },
  { key: "pink", hex: "#FF8FC0" },
];
const emptyForm = {
  title: "",
  description: "",
  icon: "📘",
  color: "yellow",
  isPublished: true,
  faculty: [],
};

const AdminCoursesPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const [facultyList, setFacultyList] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null); // null | {mode:"create"} | {mode:"edit", course}
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [drawer, setDrawer] = useState(null); // {course, students, loading}
  const [toast, setToast] = useState("");

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2200);
  };

  const load = async () => {
    try {
      const res = await adminGetCourses();
      setCourses(res.data.courses);
    } catch (err) {
      console.error("Failed to load courses:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setForm(emptyForm);
    setFormError("");
    setModal({ mode: "create" });
  };

  useEffect(() => {
    if (isAdmin) platformUsers({ role: "faculty" }).then((r) => setFacultyList(r.data.users.filter((u) => u.approved && u.active))).catch(() => {});
  }, [isAdmin]);

  const openEdit = (c) => {
    setForm({
      faculty: (c.faculty || []).map((f) => f._id),
      title: c.title,
      description: c.description || "",
      icon: c.icon,
      color: c.color,
      isPublished: c.isPublished,
    });
    setFormError("");
    setModal({ mode: "edit", course: c });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return setFormError("Please enter a course title.");
    setSaving(true);
    setFormError("");
    try {
      if (modal.mode === "create") {
        await adminCreateCourse(form);
        showToast("✅ Course created");
      } else {
        await adminUpdateCourse(modal.course._id, form);
        showToast("✅ Course updated");
      }
      setModal(null);
      await load();
    } catch (err) {
      setFormError(err.response?.data?.message || "Something went wrong.");
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (c) => {
    try {
      await adminUpdateCourse(c._id, { isPublished: !c.isPublished });
      setCourses((prev) =>
        prev.map((x) =>
          x._id === c._id ? { ...x, isPublished: !c.isPublished } : x,
        ),
      );
      showToast(
        c.isPublished
          ? "Course hidden from students"
          : "🎉 Course is now live!",
      );
    } catch {
      showToast("Could not update the course.");
    }
  };

  const handleDelete = async (c) => {
    if (!window.confirm(`Delete the course "${c.title}"?`)) return;
    try {
      await adminDeleteCourse(c._id);
      setCourses((prev) => prev.filter((x) => x._id !== c._id));
      showToast("Course deleted");
    } catch (err) {
      const data = err.response?.data;
      if (data?.contentCount) {
        const ok = window.confirm(
          `${data.message}\n\nDelete the course AND all ${data.contentCount} content items?`,
        );
        if (ok) {
          try {
            await adminDeleteCourse(c._id, true);
            setCourses((prev) => prev.filter((x) => x._id !== c._id));
            showToast("Course and its content deleted");
          } catch {
            showToast("Could not delete the course.");
          }
        }
      } else {
        showToast("Could not delete the course.");
      }
    }
  };

  const openStudents = async (c) => {
    setDrawer({ course: c, students: [], loading: true });
    try {
      const res = await adminGetCourseStudents(c._id);
      setDrawer({ course: c, students: res.data.students, loading: false });
    } catch {
      setDrawer({ course: c, students: [], loading: false });
    }
  };

  const handleRemoveStudent = async (student) => {
    if (!window.confirm(`Remove ${student.name} from ${drawer.course.title}?`))
      return;
    try {
      await adminRemoveStudent(drawer.course._id, student._id);
      setDrawer((d) => ({
        ...d,
        students: d.students.filter((s) => s._id !== student._id),
      }));
      setCourses((prev) =>
        prev.map((x) =>
          x._id === drawer.course._id
            ? { ...x, studentCount: Math.max(0, x.studentCount - 1) }
            : x,
        ),
      );
    } catch {
      showToast("Could not remove the student.");
    }
  };

  const totalEnrollments = courses.reduce((n, c) => n + c.studentCount, 0);
  const totalContent = courses.reduce((n, c) => n + c.contentCount, 0);
  const liveCount = courses.filter((c) => c.isPublished).length;

  return (
    <MainLayout>
      <div className="adminCoursesPage">
        <div className="acp-header">
          <div>
            <h1 className="acp-title">Admin Panel</h1>
            <p className="acp-sub">
              Create courses, manage content and see who is learning.
            </p>
          </div>
          <button className="btnPrimary" onClick={openCreate}>
            ＋ New course
          </button>
        </div>

        <AdminTabs />

        <div className="acp-stats">
          <div className="acp-stat">
            <span>📚</span>
            <div>
              <b>{courses.length}</b>
              <small>Courses</small>
            </div>
          </div>
          <div className="acp-stat">
            <span>🟢</span>
            <div>
              <b>{liveCount}</b>
              <small>Live</small>
            </div>
          </div>
          <div className="acp-stat">
            <span>👥</span>
            <div>
              <b>{totalEnrollments}</b>
              <small>Enrollments</small>
            </div>
          </div>
          <div className="acp-stat">
            <span>📄</span>
            <div>
              <b>{totalContent}</b>
              <small>Content items</small>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="acp-grid">
            {[1, 2, 3].map((i) => (
              <div key={i} className="acp-card acp-skeleton" />
            ))}
          </div>
        ) : courses.length === 0 ? (
          <div className="acp-empty">
            <span>🌱</span>
            <p>No courses yet. Click “New course” to create the first one.</p>
          </div>
        ) : (
          <div className="acp-grid">
            {courses.map((c, i) => (
              <div
                key={c._id}
                className={`acp-card acp-card--${c.color}`}
                style={{ animationDelay: `${i * 35}ms` }}
              >
                <div className="acp-card__head">
                  <span className="acp-card__icon">{c.icon}</span>
                  <div className="acp-card__titles">
                    <h3>{c.title}</h3>
                    <code>{c.slug}</code>
                  </div>
                  <button
                    className={`acp-status ${c.isPublished ? "acp-status--live" : "acp-status--draft"}`}
                    onClick={() => togglePublish(c)}
                    title="Click to switch between Live and Draft"
                  >
                    {c.isPublished ? "● Live" : "○ Draft"}
                  </button>
                </div>
                <p className="acp-card__desc">
                  {c.description || "No description yet."}
                </p>
                <div className="acp-card__stats">
                  <span>👥 {c.studentCount} students</span>
                  <span>📄 {c.contentCount} items</span>
                </div>
                <div className="acp-chips">
                  <span className="acp-chip">
                    📚 {c.stats?.modules || 0} Modules
                  </span>
                  <span className="acp-chip">
                    📝 {c.stats?.notes || 0} Notes
                  </span>
                  <span className="acp-chip">❓ {c.stats?.mcqs || 0} MCQs</span>
                  <span className="acp-chip">
                    ✅ {c.stats?.quizzes || 0} Quizzes
                  </span>
                  <span className="acp-chip">
                    ⏱️ {c.stats?.tests || 0} Mock tests
                  </span>
                  <span className="acp-chip">
                    🎬 {c.stats?.videos || 0} Videos
                  </span>
                </div>
                <div className="acp-card__actions">
                  <button
                    className="btnPrimary"
                    onClick={() =>
                      navigate("/admin/content/new", {
                        state: { subject: c.slug },
                      })
                    }
                  >
                    ＋ Content
                  </button>
                  <button className="btnGhost" onClick={() => openStudents(c)}>
                    👥 Students
                  </button>
                  <button className="btnGhost" onClick={() => openEdit(c)}>
                    ✏️ Edit
                  </button>
                  {isAdmin && (
                    <button
                      className="btnGhost acp-del"
                      onClick={() => handleDelete(c)}
                    >
                      🗑
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {modal && (
        <div className="acp-overlay" onClick={() => setModal(null)}>
          <form
            className="acp-modal"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSave}
          >
            <h2>{modal.mode === "create" ? "New course" : "Edit course"}</h2>
            {formError && <p className="acp-error">{formError}</p>}

            <label>Course title</label>
            <input
              className="acp-input"
              autoFocus
              value={form.title}
              onChange={(e) =>
                setForm((f) => ({ ...f, title: e.target.value }))
              }
              placeholder="e.g. Machine Learning Basics"
            />
            {modal.mode === "edit" && (
              <p className="acp-hint">
                Short name: <code>{modal.course.slug}</code> (cannot be changed)
              </p>
            )}

            <label>Description</label>
            <textarea
              className="acp-input"
              rows={3}
              value={form.description}
              onChange={(e) =>
                setForm((f) => ({ ...f, description: e.target.value }))
              }
              placeholder="What will students learn?"
            />

            <label>Icon</label>
            <div className="acp-icons">
              {ICONS.map((ic) => (
                <button
                  type="button"
                  key={ic}
                  className={`acp-iconBtn ${form.icon === ic ? "acp-iconBtn--on" : ""}`}
                  onClick={() => setForm((f) => ({ ...f, icon: ic }))}
                >
                  {ic}
                </button>
              ))}
            </div>

            <label>Colour</label>
            <div className="acp-colors">
              {COLORS.map((c) => (
                <button
                  type="button"
                  key={c.key}
                  aria-label={c.key}
                  className={`acp-swatch ${form.color === c.key ? "acp-swatch--on" : ""}`}
                  style={{ background: c.hex }}
                  onClick={() => setForm((f) => ({ ...f, color: c.key }))}
                />
              ))}
            </div>

            <label className="acp-check">
              <input
                type="checkbox"
                checked={form.isPublished}
                onChange={(e) =>
                  setForm((f) => ({ ...f, isPublished: e.target.checked }))
                }
              />
              Publish now (visible to students)
            </label>

            {isAdmin && (
              <>
                <label>Faculty who teach this course</label>
                {facultyList.length === 0 ? (
                  <p className="acp-hint">No approved faculty yet. Create or approve faculty in Users & roles.</p>
                ) : (
                  <div className="acp-facultyBox">
                    {facultyList.map((fa) => (
                      <label key={fa._id} className="acp-check">
                        <input
                          type="checkbox"
                          checked={form.faculty.includes(fa._id)}
                          onChange={(e) =>
                            setForm((f) => ({
                              ...f,
                              faculty: e.target.checked ? [...f.faculty, fa._id] : f.faculty.filter((x) => x !== fa._id),
                            }))
                          }
                        />
                        {fa.name} <small style={{ color: "#94a3b8" }}>{fa.email}</small>
                      </label>
                    ))}
                  </div>
                )}
              </>
            )}

            <div className="acp-modal__actions">
              <button
                type="button"
                className="btnGhost"
                onClick={() => setModal(null)}
              >
                Cancel
              </button>
              <button type="submit" className="btnPrimary" disabled={saving}>
                {saving
                  ? "Saving..."
                  : modal.mode === "create"
                    ? "Create course"
                    : "Save changes"}
              </button>
            </div>
          </form>
        </div>
      )}

      {drawer && (
        <div
          className="acp-overlay acp-overlay--right"
          onClick={() => setDrawer(null)}
        >
          <aside className="acp-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="acp-drawer__head">
              <h2>
                {drawer.course.icon} {drawer.course.title}
              </h2>
              <button className="btnGhost" onClick={() => setDrawer(null)}>
                ✕
              </button>
            </div>
            <p className="acp-sub">
              {drawer.students.length} enrolled students
            </p>
            {drawer.loading ? (
              <p className="acp-hint">Loading...</p>
            ) : drawer.students.length === 0 ? (
              <p className="acp-hint">No students have joined yet.</p>
            ) : (
              <ul className="acp-students">
                {drawer.students.map((s) => (
                  <li key={s._id}>
                    <span className="acp-avatar">
                      {s.name?.charAt(0).toUpperCase()}
                    </span>
                    <div className="acp-students__info">
                      <strong>{s.name}</strong>
                      <small>{s.email}</small>
                    </div>
                    <button
                      className="btnGhost acp-del"
                      onClick={() => handleRemoveStudent(s)}
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </aside>
        </div>
      )}

      {toast && <div className="acp-toast">{toast}</div>}
    </MainLayout>
  );
};

export default AdminCoursesPage;
