import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import AdminLayout from "../layouts/AdminLayout";
import { getAllContentAdmin, deleteContent, adminGetCourses } from "../services/api";
import "../styles/AdminContentPage.css";

const TYPE_META = {
  note: { label: "Note", tone: "blue" },
  pdf: { label: "PDF", tone: "red" },
  resource: { label: "Resource", tone: "teal" },
  quiz: { label: "Quiz", tone: "violet" },
  mcq: { label: "MCQ Set", tone: "indigo" },
  mockTest: { label: "Mock Test", tone: "amber" },
  video: { label: "Video", tone: "pink" },
  interviewQuestion: { label: "Interview Q", tone: "green" },
  dsaProblem: { label: "DSA Problem", tone: "slate" },
  resumeTemplate: { label: "Resume Tpl", tone: "slate" },
  companyQuestion: { label: "Company Q", tone: "slate" },
  codingChallenge: { label: "Coding", tone: "slate" },
};
const PAGE_SIZE = 12;

const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString(undefined, { day: "2-digit", month: "short", year: "numeric" }) : "—";
const titleOf = (c) => c.title || c.question || "(untitled)";

export default function AdminContentPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [course, setCourse] = useState("all");
  const [type, setType] = useState("all");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [confirm, setConfirm] = useState(null);
  const [toast, setToast] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const [c, r] = await Promise.all([adminGetCourses(), getAllContentAdmin({})]);
        setCourses(c.data.courses || []);
        setItems(r.data.content || []);
      } catch (e) {
        console.error("Failed to load content:", e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const courseTitle = (slug) => courses.find((c) => c.slug === slug)?.title || slug;

  const scoped = useMemo(
    () => (course === "all" ? items : items.filter((i) => i.subject === course)),
    [items, course]
  );

  const stats = useMemo(() => {
    const n = (t) => scoped.filter((i) => i.type === t).length;
    return [
      { k: "Total items", v: scoped.length, i: "📦" },
      { k: "Notes", v: n("note") + n("pdf"), i: "📝" },
      { k: "MCQ sets", v: n("mcq"), i: "❓" },
      { k: "Quizzes", v: n("quiz"), i: "✅" },
      { k: "Mock tests", v: n("mockTest"), i: "⏱️" },
      { k: "Videos", v: n("video"), i: "🎬" },
    ];
  }, [scoped]);

  const typesPresent = useMemo(() => [...new Set(scoped.map((i) => i.type))], [scoped]);

  const filtered = useMemo(() => {
    let list = scoped.filter((i) => type === "all" || i.type === type);
    if (q.trim()) {
      const s = q.toLowerCase();
      list = list.filter(
        (i) =>
          titleOf(i).toLowerCase().includes(s) ||
          (i.module || "").toLowerCase().includes(s) ||
          (i.subtopic || "").toLowerCase().includes(s)
      );
    }
    const by = {
      newest: (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0),
      oldest: (a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0),
      title: (a, b) => titleOf(a).localeCompare(titleOf(b)),
      type: (a, b) => a.type.localeCompare(b.type) || titleOf(a).localeCompare(titleOf(b)),
    };
    return [...list].sort(by[sort]);
  }, [scoped, type, q, sort]);

  useEffect(() => setPage(1), [course, type, q, sort]);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const rows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const doDelete = async () => {
    const item = confirm;
    setConfirm(null);
    try {
      await deleteContent(item._id);
      setItems((prev) => prev.filter((c) => c._id !== item._id));
      window.dispatchEvent(new Event("content-deleted"));
      setToast("Content deleted");
    } catch {
      setToast("Could not delete. Please try again.");
    }
    setTimeout(() => setToast(""), 2200);
  };

  return (
    <AdminLayout>
      <div className="acn">
        <div className="acn-head">
          <div>
            <h1>Content library</h1>
            <p>All notes, question sets, mock tests, videos and resources across your courses.</p>
          </div>
          <div className="acn-headBtns">
            <button className="acn-btn" onClick={() => navigate("/admin/import")}>
              ⬆ Import from document
            </button>
            <button className="acn-btn acn-btn--primary" onClick={() => navigate("/admin/content/new")}>
              ＋ Add content
            </button>
          </div>
        </div>

        <div className="acn-stats">
          {stats.map((s) => (
            <div key={s.k} className="acn-stat">
              <span>{s.i}</span>
              <div>
                <b>{s.v}</b>
                <small>{s.k}</small>
              </div>
            </div>
          ))}
        </div>

        <div className="acn-card">
          <div className="acn-toolbar">
            <input
              className="acn-input acn-search"
              placeholder="Search by title, module or topic…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            <select className="acn-input" value={course} onChange={(e) => { setCourse(e.target.value); setType("all"); }}>
              <option value="all">All courses</option>
              {courses.map((c) => (
                <option key={c._id} value={c.slug}>{c.title}</option>
              ))}
              <option value="placement">Placement Hub</option>
            </select>
            <select className="acn-input" value={type} onChange={(e) => setType(e.target.value)}>
              <option value="all">All types</option>
              {typesPresent.map((t) => (
                <option key={t} value={t}>{TYPE_META[t]?.label || t}</option>
              ))}
            </select>
            <select className="acn-input" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="title">Title A–Z</option>
              <option value="type">Type</option>
            </select>
          </div>

          <div className="acn-tableWrap">
            <table className="acn-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Type</th>
                  <th>Course</th>
                  <th>Module</th>
                  <th>Details</th>
                  <th>Added</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan="7" className="acn-empty">Loading content…</td></tr>
                ) : rows.length === 0 ? (
                  <tr><td colSpan="7" className="acn-empty">No content matches your filters.</td></tr>
                ) : (
                  rows.map((it) => {
                    const meta = TYPE_META[it.type] || { label: it.type, tone: "slate" };
                    const detail = it.questionBank?.length
                      ? `${it.questionBank.length} questions`
                      : it.duration
                        ? `${it.duration} min`
                        : it.difficulty || "";
                    return (
                      <tr key={it._id}>
                        <td className="acn-titleCell">
                          <b>{titleOf(it)}</b>
                          {it.subtopic && <small>{it.subtopic}</small>}
                        </td>
                        <td><span className={`acn-badge acn-badge--${meta.tone}`}>{meta.label}</span></td>
                        <td>{courseTitle(it.subject)}</td>
                        <td className="acn-muted">{it.module || "—"}</td>
                        <td className="acn-muted">{detail || "—"}</td>
                        <td className="acn-muted">{fmtDate(it.createdAt)}</td>
                        <td className="acn-actions">
                          <button className="acn-icon" title="Edit" onClick={() => navigate(`/admin/content/${it._id}/edit`)}>✏️</button>
                          <button className="acn-icon acn-icon--danger" title="Delete" onClick={() => setConfirm(it)}>🗑</button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="acn-foot">
            <span>
              {filtered.length === 0
                ? "0 results"
                : `Showing ${(page - 1) * PAGE_SIZE + 1}–${Math.min(page * PAGE_SIZE, filtered.length)} of ${filtered.length}`}
            </span>
            <div className="acn-pager">
              <button disabled={page === 1} onClick={() => setPage((p) => p - 1)}>‹ Prev</button>
              <b>{page} / {pages}</b>
              <button disabled={page === pages} onClick={() => setPage((p) => p + 1)}>Next ›</button>
            </div>
          </div>
        </div>
      </div>

      {confirm && (
        <div className="acn-overlay" onClick={() => setConfirm(null)}>
          <div className="acn-modal" onClick={(e) => e.stopPropagation()}>
            <h3>Delete this content?</h3>
            <p><b>{titleOf(confirm)}</b> will be removed for all students. This cannot be undone.</p>
            <div className="acn-modal__actions">
              <button className="acn-btn" onClick={() => setConfirm(null)}>Cancel</button>
              <button className="acn-btn acn-btn--danger" onClick={doDelete}>Delete</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="acn-toast">{toast}</div>}
    </AdminLayout>
  );
}
