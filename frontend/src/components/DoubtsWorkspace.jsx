import { useState, useEffect, useRef, useCallback } from "react";
import {
  getDoubts,
  getDoubt,
  createDoubt,
  sendDoubtMessage,
  setDoubtStatus,
  getMentorSuggestions,
  assignDoubtMentor,
  getMyCourses,
  adminGetCourses,
} from "../services/api";
import { useAuth } from "../context/AuthContext";
import "../styles/doubts.css";

const ago = (d) => {
  const s = Math.floor((Date.now() - new Date(d).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
};
const clock = (d) =>
  new Date(d).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

export default function DoubtsWorkspace({ mode }) {
  const isFaculty = mode === "faculty";
  const { user } = useAuth();
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("all");
  const [course, setCourse] = useState("all");
  const [q, setQ] = useState("");
  const [courses, setCourses] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [thread, setThread] = useState(null);
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ subject: "", topic: "", title: "", text: "" });
  const [formErr, setFormErr] = useState("");
  const [mentors, setMentors] = useState([]);
  const [showMentors, setShowMentors] = useState(false);
  const bottomRef = useRef(null);

  const loadList = useCallback(async () => {
    try {
      const params = {};
      if (status !== "all") params.status = status;
      if (course !== "all") params.subject = course;
      const res = await getDoubts(params);
      setList(res.data.doubts);
    } catch (e) {
      console.error("doubts list:", e);
    } finally {
      setLoading(false);
    }
  }, [status, course]);

  const loadThread = useCallback(async (id) => {
    if (!id) return;
    try {
      const res = await getDoubt(id);
      setThread({ ...res.data.doubt, viewerRole: res.data.viewerRole });
    } catch (e) {
      console.error("doubt thread:", e);
    }
  }, []);

  useEffect(() => {
    (isFaculty ? adminGetCourses() : getMyCourses())
      .then((r) => setCourses(r.data.courses || []))
      .catch(() => {});
  }, [isFaculty]);

  useEffect(() => {
    loadList();
  }, [loadList]);

  useEffect(() => {
    loadThread(activeId);
  }, [activeId, loadThread]);

  // light "live chat": refresh every 8 seconds
  useEffect(() => {
    const t = setInterval(() => {
      loadList();
      if (activeId) loadThread(activeId);
    }, 8000);
    return () => clearInterval(t);
  }, [activeId, loadList, loadThread]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [thread?.messages?.length]);

  const send = async (e) => {
    e.preventDefault();
    if (!reply.trim() || sending) return;
    setSending(true);
    try {
      await sendDoubtMessage(activeId, reply.trim());
      setReply("");
      await loadThread(activeId);
      loadList();
    } finally {
      setSending(false);
    }
  };

  const toggleStatus = async () => {
    const next = thread.status === "open" ? "resolved" : "open";
    await setDoubtStatus(activeId, next);
    await loadThread(activeId);
    loadList();
  };

  const openMentorPicker = async () => {
    setShowMentors(true);
    try {
      const r = await getMentorSuggestions(activeId);
      setMentors(r.data.suggestions || []);
    } catch {
      setMentors([]);
    }
  };
  const chooseMentor = async (id) => {
    await assignDoubtMentor(activeId, id);
    setShowMentors(false);
    await loadThread(activeId);
    loadList();
  };

  const submitNew = async (e) => {
    e.preventDefault();
    if (!form.subject || !form.title.trim() || !form.text.trim()) {
      return setFormErr("Choose a course and fill in the title and your question.");
    }
    try {
      const res = await createDoubt(form);
      setShowForm(false);
      setForm({ subject: "", topic: "", title: "", text: "" });
      setFormErr("");
      await loadList();
      setActiveId(res.data.doubt._id);
    } catch (err) {
      setFormErr(err.response?.data?.message || "Could not post the doubt.");
    }
  };

  const shown = list.filter(
    (d) =>
      !q.trim() ||
      d.title.toLowerCase().includes(q.toLowerCase()) ||
      d.student?.name?.toLowerCase().includes(q.toLowerCase())
  );
  const openCount = list.filter((d) => d.status === "open").length;
  const viewer = thread?.viewerRole || (isFaculty ? "faculty" : "student");
  const waiting = list.filter((d) => d.status === "open" && d.lastSender === "student").length;

  return (
    <div className={`dbt dbt--${isFaculty ? "faculty" : "student"}`}>
      <div className="dbt-head">
        <div>
          <h1>{isFaculty ? "Student Doubts" : "Ask a Doubt"}</h1>
          <p>
            {isFaculty
              ? `${waiting} waiting for your reply · ${openCount} open in total`
              : "Stuck on something? Ask your faculty and get help right here."}
          </p>
        </div>
        {!isFaculty && (
          <button className="dbt-btn dbt-btn--primary" onClick={() => setShowForm(true)}>
            ＋ New doubt
          </button>
        )}
      </div>

      <div className="dbt-grid">
        {/* LEFT: inbox */}
        <section className="dbt-list">
          <div className="dbt-filters">
            <input
              className="dbt-input"
              placeholder={isFaculty ? "Search title or student…" : "Search my doubts…"}
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            <div className="dbt-tabs">
              {["all", "open", "resolved"].map((s) => (
                <button
                  key={s}
                  className={status === s ? "on" : ""}
                  onClick={() => setStatus(s)}
                >
                  {s[0].toUpperCase() + s.slice(1)}
                </button>
              ))}
            </div>
            {isFaculty && (
              <select
                className="dbt-input"
                value={course}
                onChange={(e) => setCourse(e.target.value)}
              >
                <option value="all">All courses</option>
                {courses.map((c) => (
                  <option key={c._id} value={c.slug}>
                    {c.title}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="dbt-items">
            {loading ? (
              <p className="dbt-muted">Loading…</p>
            ) : shown.length === 0 ? (
              <div className="dbt-empty">
                <span>💬</span>
                <p>{isFaculty ? "No doubts here. All clear!" : "No doubts yet. Ask your first one."}</p>
              </div>
            ) : (
              shown.map((d) => (
                <button
                  key={d._id}
                  className={`dbt-item ${activeId === d._id ? "on" : ""}`}
                  onClick={() => setActiveId(d._id)}
                >
                  <div className="dbt-item__top">
                    <span className="dbt-chip">{d.subject}</span>
                    <span className={`dbt-state dbt-state--${d.status}`}>{d.status}</span>
                  </div>
                  <b>{d.title}</b>
                  <small>
                    {(isFaculty || d.viewerRole === "mentor") && d.student?.name ? `${d.student.name} · ` : ""}
                    {d.viewerRole === "mentor" ? "🤝 You are the mentor · " : d.mentor ? `🤝 ${d.mentor.name} · ` : ""}
                    {d.replies} repl{d.replies === 1 ? "y" : "ies"} · {ago(d.lastMessageAt)}
                  </small>
                  {isFaculty && d.status === "open" && d.lastSender === "student" && (
                    <i className="dbt-dot" title="Waiting for faculty" />
                  )}
                </button>
              ))
            )}
          </div>
        </section>

        {/* RIGHT: chat */}
        <section className="dbt-chat">
          {!thread || thread._id !== activeId ? (
            <div className="dbt-empty dbt-empty--big">
              <span>🧑‍🏫</span>
              <p>Select a doubt to see the conversation.</p>
            </div>
          ) : (
            <>
              <div className="dbt-chat__head">
                <div>
                  <h2>{thread.title}</h2>
                  <small>
                    <span className="dbt-chip">{thread.subject}</span>
                    {thread.topic && <span className="dbt-chip dbt-chip--soft">{thread.topic}</span>}
                    {viewer !== "student" && ` Asked by ${thread.student?.name}`}
                    {thread.mentor && ` · 🤝 Mentor: ${thread.mentor.name}`}
                  </small>
                </div>
                <div className="dbt-actions">
                  {isFaculty && (
                    <button className="dbt-btn" onClick={openMentorPicker}>
                      🤝 {thread.mentor ? "Change mentor" : "Choose mentor"}
                    </button>
                  )}
                  {viewer !== "mentor" && (
                    <button className="dbt-btn" onClick={toggleStatus}>
                      {thread.status === "open" ? "✓ Mark resolved" : "↺ Reopen"}
                    </button>
                  )}
                </div>
              </div>

              <div className="dbt-msgs">
                {thread.messages.map((m) => {
                  const mine = m.senderRole === viewer;
                  return (
                    <div key={m._id} className={`dbt-msg ${mine ? "mine" : "theirs"}`}>
                      <div className="dbt-bubble">
                        <small>
                          {m.senderRole === "faculty"
                            ? "👩‍🏫 Faculty"
                            : m.senderRole === "mentor"
                            ? `🤝 ${m.sender?.name || "Mentor"} (peer mentor)`
                            : `🎓 ${m.sender?.name || "Student"}`}
                        </small>
                        <p>{m.text}</p>
                        <em>{clock(m.createdAt)}</em>
                      </div>
                    </div>
                  );
                })}
                <div ref={bottomRef} />
              </div>

              <form className="dbt-compose" onSubmit={send}>
                <textarea
                  className="dbt-input"
                  rows={2}
                  placeholder={viewer === "faculty" ? "Write your answer…" : viewer === "mentor" ? "Help your classmate…" : "Write a follow-up…"}
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) send(e);
                  }}
                />
                <button className="dbt-btn dbt-btn--primary" disabled={sending || !reply.trim()}>
                  {sending ? "…" : "Send"}
                </button>
              </form>
            </>
          )}
        </section>
      </div>

      {showMentors && (
        <div className="dbt-overlay" onClick={() => setShowMentors(false)}>
          <div className="dbt-modal" onClick={(e) => e.stopPropagation()}>
            <h2>Choose a peer mentor</h2>
            <p className="dbt-muted">Top students enrolled in this course. They get a notification and can reply in this chat.</p>
            {mentors.length === 0 ? (
              <p className="dbt-muted">No strong students found in this course yet.</p>
            ) : (
              mentors.map((m) => (
                <button key={m._id} type="button" className="dbt-mentor" onClick={() => chooseMentor(m._id)}>
                  <b>{m.name}</b>
                  <span>Readiness {Math.round(m.readiness)}%</span>
                </button>
              ))
            )}
            <div className="dbt-modal__actions">
              {thread?.mentor && (
                <button type="button" className="dbt-btn" onClick={() => chooseMentor(null)}>Remove mentor</button>
              )}
              <button type="button" className="dbt-btn" onClick={() => setShowMentors(false)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {showForm && (
        <div className="dbt-overlay" onClick={() => setShowForm(false)}>
          <form className="dbt-modal" onClick={(e) => e.stopPropagation()} onSubmit={submitNew}>
            <h2>Ask a new doubt</h2>
            {formErr && <p className="dbt-err">{formErr}</p>}
            <label>Course</label>
            <select
              className="dbt-input"
              value={form.subject}
              onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
            >
              <option value="">Select a course you joined…</option>
              {courses.map((c) => (
                <option key={c._id} value={c.slug}>
                  {c.title}
                </option>
              ))}
            </select>
            <label>Topic (optional)</label>
            <input
              className="dbt-input"
              placeholder="e.g. Binary Trees"
              value={form.topic}
              onChange={(e) => setForm((f) => ({ ...f, topic: e.target.value }))}
            />
            <label>Title</label>
            <input
              className="dbt-input"
              placeholder="One line summary of your doubt"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            />
            <label>Your question</label>
            <textarea
              className="dbt-input"
              rows={5}
              placeholder="Explain what you tried and where you are stuck…"
              value={form.text}
              onChange={(e) => setForm((f) => ({ ...f, text: e.target.value }))}
            />
            <div className="dbt-modal__actions">
              <button type="button" className="dbt-btn" onClick={() => setShowForm(false)}>
                Cancel
              </button>
              <button className="dbt-btn dbt-btn--primary">Post doubt</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
