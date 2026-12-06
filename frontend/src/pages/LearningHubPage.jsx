import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import MainLayout from "../layouts/MainLayout";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  getContentBySubject,
  getMyCourses,
  getCourseCatalog,
  enrollCourse,
  unenrollCourse,
  getProgressForSubject,
  toggleProgress,
  submitQuizAttempt,
  submitMockTestAttempt,
  getSubjectsSummary,
  recordVisit,
} from "../services/api";
import "../styles/LearningHubPage.css";
import { useLocation, useNavigate } from "react-router-dom";

// ─── Data — swap these out or fetch from your API ──────────────────────────────
// Each subject can have: notes[], pdfs[], resources[], quizzes[], mcqs[],
// interviewQuestions[], mockTests[]
// For now everything is empty arrays — UI will show "No content yet" states.
// When you add real data, the lists will render automatically.

const SUBJECTS = [
  {
    id: "dsa",
    name: "DSA",
    icon: "🧩",
    accent: "purple",
    desc: "Data Structures & Algorithms",
    notes: [],
    pdfs: [],
    resources: [],
    quizzes: [],
    mcqs: [],
    interviewQuestions: [],
    mockTests: [],
  },
  {
    id: "oops",
    name: "OOPS",
    icon: "🔷",
    accent: "blue",
    desc: "Object Oriented Programming",
    notes: [],
    pdfs: [],
    resources: [],
    quizzes: [],
    mcqs: [],
    interviewQuestions: [],
    mockTests: [],
  },
  {
    id: "dbms",
    name: "DBMS",
    icon: "🗄️",
    accent: "cyan",
    desc: "Database Management Systems",
    notes: [],
    pdfs: [],
    resources: [],
    quizzes: [],
    mcqs: [],
    interviewQuestions: [],
    mockTests: [],
  },
  {
    id: "os",
    name: "OS",
    icon: "⚙️",
    accent: "orange",
    desc: "Operating Systems",

    notes: [],
    pdfs: [],
    resources: [],
    quizzes: [],
    mcqs: [],
    interviewQuestions: [],
    mockTests: [],
  },
  {
    id: "cn",
    name: "CN",
    icon: "🌐",
    accent: "green",
    desc: "Computer Networks",

    notes: [],
    pdfs: [],
    resources: [],
    quizzes: [],
    mcqs: [],
    interviewQuestions: [],
    mockTests: [],
  },
  {
    id: "aptitude",
    name: "Aptitude",
    icon: "🧮",
    accent: "amber",
    desc: "Quantitative & Logical",

    notes: [],
    pdfs: [],
    resources: [],
    quizzes: [],
    mcqs: [],
    interviewQuestions: [],
    mockTests: [],
  },
  {
    id: "interview",
    name: "Interview Prep",
    icon: "🎯",
    accent: "pink",
    desc: "HR & Technical Skills",

    notes: [],
    pdfs: [],
    resources: [],
    quizzes: [],
    mcqs: [],
    interviewQuestions: [],
    mockTests: [],
  },
  {
    id: "webdev",
    name: "Web Dev",
    icon: "💻",
    accent: "red",
    desc: "Frontend & Backend Dev",

    notes: [],
    pdfs: [],
    resources: [],
    quizzes: [],
    mcqs: [],
    interviewQuestions: [],
    mockTests: [],
  },
];

// ─── Progress bar ───────────────────────────────────────────────────────────────
function ProgressBar({ pct }) {
  return (
    <div className="lh-barWrap">
      <div className="lh-barTrack">
        <div className="lh-barFill" style={{ width: `${pct}%` }} />
      </div>
      <span className="lh-barPct">{pct}%</span>
    </div>
  );
}

// ─── Subject card ───────────────────────────────────────────────────────────────
function SubjectCard({ subject, onClick }) {
  const {
    name,
    icon,
    accent,
    desc,
    progress,
    moduleCount,
    quizCount,
    testCount,
    loadingStats,
  } = subject;
  return (
    <button
      className={`lh-subjectCard lh-subjectCard--${accent}`}
      onClick={() => onClick(subject)}
      aria-label={`Open ${name}`}
    >
      <div className={`lh-iconBadge lh-iconBadge--${accent}`}>
        <span className="lh-iconEmoji">{icon}</span>
      </div>
      <div className="lh-cardBody">
        <h3 className="lh-subjectName">{name}</h3>
        <p className="lh-subjectDesc">{desc}</p>
        <ProgressBar pct={progress} />
        <div className="lh-statRow">
          {loadingStats ? (
            <span className="lh-stat">Loading…</span>
          ) : (
            <>
              <span className="lh-stat">{moduleCount} Modules</span>
              <span className="lh-statDot" />
              <span className="lh-stat">{quizCount} Quizzes</span>
              <span className="lh-statDot" />
              <span className="lh-stat">{testCount} Tests</span>
            </>
          )}
        </div>
      </div>
    </button>
  );
}

// ─── Empty state ────────────────────────────────────────────────────────────────
function EmptyState({ label }) {
  return (
    <div className="lh-empty">
      <span className="lh-emptyIcon">📭</span>
      <p className="lh-emptyText">No {label} added yet.</p>
      <p className="lh-emptyHint">
        Content will appear here once it's added to this subject.
      </p>
    </div>
  );
}

// ─── Dynamic content renderers ──────────────────────────────────────────────────
// Add items to subject.notes / .quizzes / etc. and these render automatically.

function groupByModule(items) {
  const moduleMap = new Map();

  items.forEach((item) => {
    const modKey = item.module || "Uncategorized";
    if (!moduleMap.has(modKey)) {
      moduleMap.set(modKey, {
        name: modKey,
        order: item.moduleOrder ?? 0,
        subtopics: new Map(),
      });
    }
    const mod = moduleMap.get(modKey);

    const subKey = item.subtopic || "General";
    if (!mod.subtopics.has(subKey)) {
      mod.subtopics.set(subKey, {
        name: subKey,
        order: item.subtopicOrder ?? 0,
        items: [],
      });
    }
    mod.subtopics.get(subKey).items.push(item);
  });

  return Array.from(moduleMap.values())
    .sort((a, b) => a.order - b.order)
    .map((mod) => ({
      ...mod,
      subtopics: Array.from(mod.subtopics.values()).sort(
        (a, b) => a.order - b.order,
      ),
    }));
}

function NotesList({
  items,
  type = "Note",
  completedIds = [],
  onOpenNote,
  onToggleRead,
}) {
  if (!items.length) return <EmptyState label={`${type}s`} />;

  const modules = groupByModule(items);

  return (
    <div className="lh-moduleList">
      {modules.map((mod) => {
        const allItemsInModule = mod.subtopics.flatMap((s) => s.items);
        const doneCount = allItemsInModule.filter((i) =>
          completedIds.includes(i._id),
        ).length;
        const pct = allItemsInModule.length
          ? Math.round((doneCount / allItemsInModule.length) * 100)
          : 0;

        return (
          <div key={mod.name} className="lh-moduleBlock">
            <div className="lh-moduleHeader">
              <span className="lh-moduleName">{mod.name}</span>
              <div className="lh-moduleProgress">
                <div className="lh-barTrack lh-barTrack--sm">
                  <div className="lh-barFill" style={{ width: `${pct}%` }} />
                </div>
                <span className="lh-moduleProgressPct">{pct}%</span>
              </div>
            </div>

            {mod.subtopics.map((sub) => (
              <div key={sub.name} className="lh-subtopicBlock">
                <p className="lh-subtopicName">{sub.name}</p>
                {sub.items.map((item) => {
                  const isDone = completedIds.includes(item._id);
                  return (
                    <div
                      key={item._id}
                      className="lh-noteRow"
                      onClick={() => {
                        if (type === "PDF" && item.url) {
                          window.open(item.url, "_blank");
                        } else {
                          onOpenNote?.(item);
                        }
                      }}
                    >
                      <button
                        className={`lh-checkCircle ${isDone ? "lh-checkCircle--done" : ""}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleRead?.(item._id);
                        }}
                        aria-label={isDone ? "Mark as unread" : "Mark as read"}
                      >
                        {isDone && "✓"}
                      </button>

                      <span className="lh-fileIcon">📄</span>
                      <div className="lh-fileInfo">
                        <p className="lh-fileTitle">{item.title}</p>
                      </div>
                      <span className="lh-btnGhost">
                        {type === "PDF" ? "Download" : "Read"}
                      </span>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}

function ResourcesList({ items }) {
  if (!items.length) return <EmptyState label="Resources" />;
  return (
    <div className="lh-fileGrid">
      {items.map((item, i) => (
        <div key={item.id ?? i} className="lh-fileCard">
          <span className="lh-fileIcon">🔗</span>
          <div className="lh-fileInfo">
            <p className="lh-fileTitle">{item.title}</p>
            {item.source && <p className="lh-fileMeta">{item.source}</p>}
          </div>
          <a
            href={item.url ?? "#"}
            target="_blank"
            rel="noreferrer"
            className="lh-btnGhost"
            onClick={!item.url ? (e) => e.preventDefault() : undefined}
          >
            Open
          </a>
        </div>
      ))}
    </div>
  );
}

function QuizList({ items, label = "Quiz", onStartQuiz }) {
  if (!items.length) return <EmptyState label={`${label}es`} />;
  return (
    <div className="lh-quizList">
      {items.map((q) => (
        <div key={q._id} className="lh-quizCard">
          <div className="lh-quizInfo">
            <p className="lh-quizTitle">{q.title}</p>
            <p className="lh-quizMeta">
              {q.questionBank?.length ?? 0} questions
              {q.time ? ` · ${q.time}` : ""}
              {q.userBestScore !== undefined && q.userBestScore !== null
                ? ` · Best: ${q.userBestScore}%`
                : ""}
            </p>
          </div>
          {q.difficulty && (
            <span className={`lh-chip lh-chip--${q.difficulty.toLowerCase()}`}>
              {q.difficulty}
            </span>
          )}
          <button className="lh-btnPrimary" onClick={() => onStartQuiz(q)}>
            {q.userAttempts > 0 ? "Reattempt" : "Start"}
          </button>
        </div>
      ))}
    </div>
  );
}

function IQList({ items }) {
  const [open, setOpen] = useState({});
  if (!items.length) return <EmptyState label="Interview Questions" />;

  const modules = groupByModule(items);

  return (
    <div className="lh-moduleList">
      {modules.map((mod) => (
        <div key={mod.name} className="lh-moduleBlock">
          <div className="lh-moduleHeader">
            <span className="lh-moduleName">{mod.name}</span>
          </div>

          {mod.subtopics.map((sub) => (
            <div key={sub.name} className="lh-subtopicBlock">
              <p className="lh-subtopicName">{sub.name}</p>
              <div className="lh-accordionList">
                {sub.items.map((item) => {
                  const key = item._id;
                  return (
                    <div
                      key={key}
                      className={`lh-accordion ${open[key] ? "lh-accordion--open" : ""}`}
                    >
                      <button
                        className="lh-accordionQ"
                        onClick={() =>
                          setOpen((p) => ({ ...p, [key]: !p[key] }))
                        }
                      >
                        <span>{item.question}</span>
                        <span className="lh-accordionChevron">
                          {open[key] ? "▲" : "▼"}
                        </span>
                      </button>
                      {open[key] && (
                        <p className="lh-accordionA">{item.answer}</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
function MockTestList({ items, onStartMockTest }) {
  if (!items.length) return <EmptyState label="Mock Tests" />;
  return (
    <div className="lh-quizList">
      {items.map((t) => (
        <div key={t._id} className="lh-quizCard">
          <div className="lh-quizInfo">
            <p className="lh-quizTitle">{t.title}</p>
            <p className="lh-quizMeta">
              {t.questionBank?.length ?? 0} questions
              {t.duration ? ` · ${t.duration} min` : ""}
              {t.attempts ? ` · ${t.attempts} attempts` : ""}
            </p>
          </div>
          <button className="lh-btnPrimary" onClick={() => onStartMockTest(t)}>
            {t.userAttempts > 0 ? "Reattempt" : "Attempt"}
          </button>
        </div>
      ))}
    </div>
  );
}
// ─── Video tutorials ───────────────────────────────────────────────────────────
function toEmbedUrl(url = "") {
  const m = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/,
  );
  return m ? `https://www.youtube.com/embed/${m[1]}?rel=0` : null;
}
function videoThumb(url = "") {
  const yt = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/,
  );
  if (yt) return `https://img.youtube.com/vi/${yt[1]}/hqdefault.jpg`;
  if (url.includes("res.cloudinary.com") && url.includes("/video/upload/")) {
    return url
      .replace("/video/upload/", "/video/upload/so_1,w_640,h_360,c_fill/")
      .replace(/\.[a-z0-9]+$/i, ".jpg");
  }
  return null;
}

function VideoPlayerModal({ video, onClose }) {
  const rootRef = useRef(null);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => e.key === "Escape" && onClose();
    const onFs = () => {
      if (!document.fullscreenElement) onClose();
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("fullscreenchange", onFs);
    rootRef.current?.requestFullscreen?.().catch(() => {});
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("fullscreenchange", onFs);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const embed = toEmbedUrl(video.url);

  return createPortal(
    <div
      ref={rootRef}
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 2147483647,
        background: "#14100a",
        boxSizing: "border-box",
        padding: 12,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          height: "100%",
          maxWidth: 1400,
          display: "flex",
          flexDirection: "column",
          gap: 10,
        }}
      >
        {/* Top bar: title + close */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            color: "#fff",
            flexShrink: 0,
          }}
        >
          <span
            style={{
              fontWeight: 700,
              fontSize: "1rem",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {video.title}
          </span>
          <button
            onClick={onClose}
            aria-label="Close"
            style={{
              flexShrink: 0,
              width: 38,
              height: 38,
              borderRadius: "50%",
              border: 0,
              cursor: "pointer",
              background: "rgba(255,255,255,0.18)",
              color: "#fff",
              fontSize: "1rem",
            }}
          >
            ✕
          </button>
        </div>

        {/* Video area: always fits the screen, ratio kept, centered */}
        <div
          style={{
            flex: 1,
            minHeight: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {embed ? (
            <iframe
              src={`${embed}&autoplay=1`}
              title={video.title}
              allow="accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              style={{
                width: "min(100%, calc((100vh - 110px) * 16 / 9))",
                aspectRatio: "16 / 9",
                border: 0,
                borderRadius: 12,
                background: "#000",
              }}
            />
          ) : (
            <video
              src={video.url}
              controls
              autoPlay
              playsInline
              style={{
                width: "100%",
                height: "100%",
                objectFit: "contain",
                borderRadius: 12,
                background: "#000",
              }}
            />
          )}
        </div>

        {video.body && (
          <p
            style={{
              margin: 0,
              color: "#eee",
              fontSize: "0.9rem",
              maxHeight: "12vh",
              overflow: "auto",
              flexShrink: 0,
            }}
          >
            {video.body}
          </p>
        )}
      </div>
    </div>,
    document.body,
  );
}

function VideoList({ items = [], completedIds = [], onToggleRead ,onPlay}) {
  const [playing, setPlaying] = useState(null);
  if (!items.length) return <EmptyState label="videos" />;

  const groups = {};
  items.forEach((v) => {
    const key = v.module || "Video Tutorials";
    (groups[key] = groups[key] || []).push(v);
  });

  return (
    <div className="lh-videoList">
      {Object.entries(groups).map(([moduleName, vids]) => (
        <div key={moduleName}>
          <h4 className="lh-videoModule">{moduleName}</h4>
          {vids.map((v) => {
            const done = completedIds.includes(v._id);
            const thumb = videoThumb(v.url);
            return (
              <div
                key={v._id}
                className={`lh-vRow ${done ? "lh-vRow--done" : ""}`}
                 onClick={() => {
                  setPlaying(v);
                  onPlay?.(v);
                }}
              >
                <div className="lh-vThumb">
                  {thumb && (
                    <img
                      src={thumb}
                      alt=""
                      loading="lazy"
                      onError={(e) => (e.currentTarget.style.display = "none")}
                    />
                  )}
                  <span className="lh-vThumbPlay">▶</span>
                </div>

                <div className="lh-vBody">
                  <p className="lh-vTitle">{v.title}</p>
                  <p className="lh-vMeta">
                    {v.time || "Video"}
                    {done ? " · Watched ✓" : ""}
                  </p>
                  {v.body && <p className="lh-vDesc">{v.body}</p>}
                </div>

                <button
                  className="lh-btnGhost lh-vWatch"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleRead(v._id);
                  }}
                >
                  {done ? "✓ Watched" : "Mark watched"}
                </button>
              </div>
            );
          })}
        </div>
      ))}
      {playing && (
        <VideoPlayerModal video={playing} onClose={() => setPlaying(null)} />
      )}
    </div>
  );
}
// ─── Tab bar ────────────────────────────────────────────────────────────────────
const TABS = [
  { key: "notes", label: "Notes" },
  { key: "pdfs", label: "PDFs" },
  { key: "resources", label: "Resources" },
  { key: "quizzes", label: "Quizzes" },
  { key: "mcqs", label: "MCQs" },
  { key: "interviewQuestions", label: "Interview Qs" },
  { key: "mockTests", label: "Mock Tests" },
    { key: "videos", label: "Videos" },
];

function TabContent({
  tab,
  subject,
  completedIds,
  onOpenNote,
  onToggleRead,
  onStartQuiz,
  onStartMockTest,
  onPlayVideo
}) {
  switch (tab) {
    case "notes":
      return (
        <NotesList
          items={subject.notes}
          completedIds={completedIds}
          onOpenNote={onOpenNote}
          onToggleRead={onToggleRead}
        />
      );
    case "pdfs":
      return (
        <NotesList
          items={subject.pdfs}
          type="PDF"
          completedIds={completedIds}
          onOpenNote={onOpenNote}
          onToggleRead={onToggleRead}
        />
      );
    case "resources":
      return <ResourcesList items={subject.resources} />;
    case "quizzes":
      return (
        <QuizList
          items={subject.quizzes}
          label="Quiz"
          onStartQuiz={onStartQuiz}
        />
      );
    case "mcqs":
      return (
        <QuizList items={subject.mcqs} label="MCQ" onStartQuiz={onStartQuiz} />
      );
    case "interviewQuestions":
      return <IQList items={subject.interviewQuestions} />;
        case "mockTests":
      return (
        <MockTestList
          items={subject.mockTests}
          onStartMockTest={onStartMockTest}
        />
      );
       case "videos":
      return (
        <VideoList
          items={subject.videos || []}
          completedIds={completedIds}
          onToggleRead={onToggleRead}
          onPlay={onPlayVideo}
        />
      );
    default:
      return null;
  }
}
// ─── Note reading view ───────────────────────────────────────────────────────────
function flattenOrderedNotes(items) {
  const modules = groupByModule(items);
  return modules.flatMap((mod) => mod.subtopics.flatMap((sub) => sub.items));
}

function NoteReader({
  note,
  allNotes,
  isDone,
  onClose,
  onBack,
  onToggleRead,
  onNavigate,
}) {
  const orderedNotes = flattenOrderedNotes(allNotes);
  const currentIndex = orderedNotes.findIndex((n) => n._id === note._id);
  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex < orderedNotes.length - 1;

  const [moduleTransition, setModuleTransition] = useState(null); // { completedModule, nextNote }

  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, []);

  const handleNext = () => {
    if (!hasNext) return;
    const nextNote = orderedNotes[currentIndex + 1];
    if (nextNote.module && nextNote.module !== note.module) {
      setModuleTransition({ completedModule: note.module, nextNote });
    } else {
      onNavigate(nextNote);
    }
  };

  const handlePrev = () => {
    if (!hasPrev) return;
    onNavigate(orderedNotes[currentIndex - 1]);
  };

  if (moduleTransition) {
    return createPortal(
      <div
        className="lh-modalBackdrop lh-readerBackdrop"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="lh-modal lh-readerModal lh-moduleTransitionModal"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            className="lh-closeBtn lh-moduleTransitionClose"
            onClick={onClose}
            aria-label="Close"
          >
            ✕
          </button>
          <div className="lh-moduleTransition">
            <span className="lh-moduleTransitionIcon">🎉</span>
            <h2 className="lh-moduleTransitionTitle">
              {moduleTransition.completedModule} — Completed!
            </h2>
            <p className="lh-moduleTransitionDesc">
              Great work! Moving on to{" "}
              <strong>{moduleTransition.nextNote.module}</strong>.
            </p>
            <div className="lh-moduleTransitionActions">
              <button className="lh-btnGhost" onClick={onClose}>
                Back to Modules
              </button>
              <button
                className="lh-btnPrimary"
                onClick={() => {
                  const next = moduleTransition.nextNote;
                  setModuleTransition(null);
                  onNavigate(next);
                }}
              >
                Continue →
              </button>
            </div>
          </div>
        </div>
      </div>,
      document.body,
    );
  }

  return createPortal(
    <div className="lh-modalBackdrop lh-readerBackdrop" onClick={onClose}>
      <div
        className="lh-modal lh-readerModal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="lh-modalHeader">
          <button
            className="lh-iconNavBtn"
            onClick={onBack}
            aria-label="Back to modules"
          >
            ←
          </button>
          <div className="lh-modalMeta">
            <h2 className="lh-modalTitle">{note.title}</h2>
            {note.module && (
              <p className="lh-modalDesc">
                {note.module} · {note.subtopic}
              </p>
            )}
          </div>
          <button className="lh-closeBtn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        <div className="lh-readerContent">
          {note.body ? (
            <div className="lh-readerPaper">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  table: ({ node, ...props }) => (
                    <table className="lh-md-table" {...props} />
                  ),
                  thead: ({ node, ...props }) => (
                    <thead className="lh-md-thead" {...props} />
                  ),
                  th: ({ node, ...props }) => (
                    <th className="lh-md-th" {...props} />
                  ),
                  td: ({ node, ...props }) => (
                    <td className="lh-md-td" {...props} />
                  ),
                  h1: ({ node, ...props }) => (
                    <h1 className="lh-md-h1" {...props} />
                  ),
                  h2: ({ node, ...props }) => (
                    <h2 className="lh-md-h2" {...props} />
                  ),
                  h3: ({ node, ...props }) => (
                    <h3 className="lh-md-h3" {...props} />
                  ),
                  p: ({ node, ...props }) => (
                    <p className="lh-md-p" {...props} />
                  ),
                  ul: ({ node, ...props }) => (
                    <ul className="lh-md-ul" {...props} />
                  ),
                  ol: ({ node, ...props }) => (
                    <ol className="lh-md-ol" {...props} />
                  ),
                  li: ({ node, ...props }) => (
                    <li className="lh-md-li" {...props} />
                  ),
                  blockquote: ({ node, ...props }) => (
                    <blockquote className="lh-md-example" {...props} />
                  ),
                  code: ({ node, inline, ...props }) =>
                    inline ? (
                      <code className="lh-md-inlineCode" {...props} />
                    ) : (
                      <code className="lh-md-codeBlock" {...props} />
                    ),
                  pre: ({ node, ...props }) => (
                    <pre className="lh-md-pre" {...props} />
                  ),
                  strong: ({ node, ...props }) => (
                    <strong className="lh-md-strong" {...props} />
                  ),
                }}
              >
                {note.body}
              </ReactMarkdown>
            </div>
          ) : (
            <div className="lh-empty">
              <span className="lh-emptyIcon">✍️</span>
              <p className="lh-emptyText">Content coming soon</p>
              <p className="lh-emptyHint">
                The full notes for this topic are being written.
              </p>
            </div>
          )}
        </div>

        <div className="lh-readerFooter lh-readerFooter--split">
          <button
            className="lh-iconNavBtn lh-iconNavBtn--footer"
            disabled={!hasPrev}
            onClick={handlePrev}
            aria-label="Previous"
          >
            ←
          </button>
          <button
            className={`lh-btnPrimary ${isDone ? "lh-btnPrimary--done" : ""}`}
            onClick={() => onToggleRead(note._id)}
          >
            {isDone ? "✓ Marked as Read" : "Mark as Read"}
          </button>
          <button
            className="lh-iconNavBtn lh-iconNavBtn--footer"
            disabled={!hasNext}
            onClick={handleNext}
            aria-label="Next"
          >
            →
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
// ─── Quiz taking view ─────────────────────────────────────────────────────────
export function QuizPlayer({ quiz, onClose }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState(
    Array(quiz.questionBank.length).fill(null),
  );
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, []);

  const totalQuestions = quiz.questionBank.length;
  const currentQuestion = quiz.questionBank[currentIndex];
  const isLastQuestion = currentIndex === totalQuestions - 1;
  const allAnswered = selectedAnswers.every((a) => a !== null);

  const selectOption = (optionIndex) => {
    setSelectedAnswers((prev) => {
      const next = [...prev];
      next[currentIndex] = optionIndex;
      return next;
    });
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setError("");
    try {
      const res = await submitQuizAttempt(quiz._id, selectedAnswers);
      setResult(res.data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to submit quiz. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  // ── Results screen ──
  if (result) {
    return createPortal(
      <div className="lh-modalBackdrop lh-readerBackdrop" onClick={onClose}>
        <div
          className="lh-modal lh-readerModal"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="lh-modalHeader">
            <div className="lh-modalMeta">
              <h2 className="lh-modalTitle">{quiz.title} — Results</h2>
            </div>
            <button
              className="lh-closeBtn"
              onClick={onClose}
              aria-label="Close"
            >
              ✕
            </button>
          </div>

          <div className="lh-readerContent lh-quizResults">
            <div className="lh-scoreCircle">
              <span className="lh-scoreCirclePct">{result.scorePercent}%</span>
              <span className="lh-scoreCircleLabel">
                {result.correctCount} / {result.totalQuestions} correct
              </span>
            </div>

            <div className="lh-resultsList">
              {result.results.map((r, i) => (
                <div
                  key={i}
                  className={`lh-resultRow ${r.isCorrect ? "lh-resultRow--correct" : "lh-resultRow--wrong"}`}
                >
                  <span className="lh-resultIcon">
                    {r.isCorrect ? "✓" : "✕"}
                  </span>
                  <div>
                    <p className="lh-resultQuestion">{r.questionText}</p>
                    {!r.isCorrect && (
                      <p className="lh-resultAnswer">
                        Your answer:{" "}
                        {quiz.questionBank[i].options[r.selectedIndex]} ·
                        Correct:{" "}
                        {quiz.questionBank[i].options[r.correctAnswerIndex]}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lh-readerFooter">
            <button className="lh-btnPrimary" onClick={onClose}>
              Back to Modules
            </button>
          </div>
        </div>
      </div>,
      document.body,
    );
  }

  // ── Question screen ──
  return createPortal(
    <div className="lh-modalBackdrop lh-readerBackdrop" onClick={onClose}>
      <div
        className="lh-modal lh-readerModal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="lh-modalHeader">
          <div className="lh-modalMeta">
            <h2 className="lh-modalTitle">{quiz.title}</h2>
            <p className="lh-modalDesc">
              Question {currentIndex + 1} of {totalQuestions}
            </p>
          </div>
          <button className="lh-closeBtn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        <div className="lh-modalProgress">
          <div className="lh-barTrack">
            <div
              className="lh-barFill"
              style={{
                width: `${((currentIndex + 1) / totalQuestions) * 100}%`,
              }}
            />
          </div>
        </div>

        <div className="lh-readerContent">
          <div className="lh-quizQuestion">
            <p className="lh-quizQuestionText">
              {currentQuestion.questionText}
            </p>
            <div className="lh-quizOptions">
              {currentQuestion.options.map((opt, i) => (
                <button
                  key={i}
                  className={`lh-quizOption ${selectedAnswers[currentIndex] === i ? "lh-quizOption--selected" : ""}`}
                  onClick={() => selectOption(i)}
                >
                  <span className="lh-quizOptionLetter">
                    {String.fromCharCode(65 + i)}
                  </span>
                  <span>{opt}</span>
                </button>
              ))}
            </div>
          </div>
          {error && <p className="lh-quizError">{error}</p>}
        </div>

        <div className="lh-readerFooter lh-quizFooter">
          <button
            className="lh-btnGhost"
            disabled={currentIndex === 0}
            onClick={() => setCurrentIndex((i) => i - 1)}
          >
            Previous
          </button>

          {isLastQuestion ? (
            <button
              className="lh-btnPrimary"
              disabled={!allAnswered || submitting}
              onClick={handleSubmit}
            >
              {submitting ? "Submitting..." : "Submit Quiz"}
            </button>
          ) : (
            <button
              className="lh-btnPrimary"
              disabled={selectedAnswers[currentIndex] === null}
              onClick={() => setCurrentIndex((i) => i + 1)}
            >
              Next
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
// ─── Mock Test instructions screen ────────────────────────────────────────────
function MockTestInstructions({ mockTest, onClose, onStart }) {
  const [agreed, setAgreed] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [showAgreeWarning, setShowAgreeWarning] = useState(false);

  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, []);

  const totalQuestions = mockTest.questionBank.length;
  const totalMarks = totalQuestions * (mockTest.positiveMarks ?? 1);

  return createPortal(
    <div className="lh-modalBackdrop lh-readerBackdrop" onClick={onClose}>
      <div
        className="lh-modal lh-readerModal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="lh-modalHeader">
          <div className="lh-modalMeta">
            <h2 className="lh-modalTitle">{mockTest.title}</h2>
            <p className="lh-modalDesc">
              Read the instructions carefully before starting
            </p>
          </div>
          <button className="lh-closeBtn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        <div className="lh-readerContent">
          <div className="lh-instructionsWrap">
            <div className="lh-instructionStats">
              <div className="lh-instructionStat">
                <span className="lh-instructionStatValue">
                  {totalQuestions}
                </span>
                <span className="lh-instructionStatLabel">Questions</span>
              </div>
              <div className="lh-instructionStat">
                <span className="lh-instructionStatValue">
                  {mockTest.duration}
                </span>
                <span className="lh-instructionStatLabel">Minutes</span>
              </div>
              <div className="lh-instructionStat">
                <span className="lh-instructionStatValue">{totalMarks}</span>
                <span className="lh-instructionStatLabel">Total Marks</span>
              </div>
            </div>

            <h3 className="lh-instructionHeading">Marking Scheme</h3>
            <ul className="lh-instructionList">
              <li>
                Each correct answer:{" "}
                <strong>+{mockTest.positiveMarks ?? 1} mark(s)</strong>
              </li>
              <li>
                Each wrong answer:{" "}
                <strong>−{mockTest.negativeMarks ?? 0.33} mark(s)</strong>
              </li>
              <li>
                Unattempted questions: <strong>0 marks</strong> (no penalty)
              </li>
            </ul>

            <h3 className="lh-instructionHeading">General Instructions</h3>
            <ul className="lh-instructionList">
              <li>
                The test will open in <strong>fullscreen mode</strong>. Do not
                exit fullscreen or switch tabs/windows during the test.
              </li>
              <li>
                Switching tabs or exiting fullscreen will trigger a warning.
                Repeated violations will <strong>auto-submit</strong> your test.
              </li>
              <li>
                You can navigate between questions freely using Next/Previous or
                the question palette.
              </li>
              <li>
                You can mark a question <strong>"For Review"</strong> and return
                to it later before final submission.
              </li>
              <li>
                The test will <strong>auto-submit</strong> when the timer
                reaches zero.
              </li>
              <li>
                Once submitted, you cannot re-attempt this exact session — a new
                attempt starts fresh.
              </li>
            </ul>

            <label className="lh-agreeCheckbox" id="agree-checkbox-label">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
              />
              <span>
                I have read and understood the instructions above, and agree to
                take the test under these conditions.
              </span>
            </label>
            {showAgreeWarning && (
              <p className="lh-agreeWarning">
                ⚠ Please check the box above to continue.
              </p>
            )}
          </div>
        </div>

        <div className="lh-readerFooter">
          <button
            className="lh-btnPrimary"
            onClick={() => {
              if (!agreed) {
                setShowAgreeWarning(true);
                document
                  .getElementById("agree-checkbox-label")
                  ?.scrollIntoView({
                    behavior: "smooth",
                    block: "center",
                  });
              } else {
                setShowConfirm(true);
              }
            }}
          >
            Start Test — Enter Fullscreen
          </button>
        </div>
      </div>

      {showConfirm && (
        <div
          className="lh-confirmBackdrop"
          onClick={() => setShowConfirm(false)}
        >
          <div className="lh-confirmBox" onClick={(e) => e.stopPropagation()}>
            <div className="lh-confirmIcon">⚠️</div>
            <h3 className="lh-confirmTitle">Entering Fullscreen Mode</h3>
            <p className="lh-confirmText">
              Your test will now open in fullscreen. Exiting fullscreen or
              switching tabs during the test will count as a violation and may
              auto-submit your test. Make sure you're ready before continuing.
            </p>
            <div className="lh-confirmActions">
              <button
                className="lh-btnGhost"
                onClick={() => setShowConfirm(false)}
              >
                Cancel
              </button>
              <button
                className="lh-btnPrimary"
                onClick={() => {
                  setShowConfirm(false);
                  onStart(mockTest);
                }}
              >
                I'm Ready — Start
              </button>
            </div>
          </div>
        </div>
      )}
    </div>,
    document.body,
  );
}
// ─── Mock Test player (fullscreen + violation tracking) ──────────────────────
const MAX_VIOLATIONS = 3;

function MockTestPlayer({ mockTest, onExit, onSubmitted }) {
  const totalQuestions = mockTest.questionBank.length;
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState(
    Array(totalQuestions)
      .fill(null)
      .map(() => ({ selectedIndex: null, status: "not-visited" })),
  );
  const [violationCount, setViolationCount] = useState(0);
  const [showViolationWarning, setShowViolationWarning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(mockTest.duration * 60);
  const startTimeRef = useState(() => Date.now())[0];
  const [showPaletteMobile, setShowPaletteMobile] = useState(false);

  useEffect(() => {
    setAnswers((prev) => {
      const next = [...prev];
      if (next[0].status === "not-visited")
        next[0] = { ...next[0], status: "not-answered" };
      return next;
    });
  }, []);

  // ── Countdown timer ──
  useEffect(() => {
    if (secondsLeft <= 0) {
      handleSubmit(true);
      return;
    }
    const timer = setInterval(() => {
      setSecondsLeft((s) => s - 1);
    }, 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsLeft]);

  // ── Enter fullscreen on mount ──
  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    const el = document.documentElement;
    if (el.requestFullscreen) {
      el.requestFullscreen().catch(() =>
        console.warn("Fullscreen request was blocked."),
      );
    }
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalOverflow;
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    };
  }, []);

  const registerViolation = () => {
    setViolationCount((prev) => {
      const next = prev + 1;
      if (next < MAX_VIOLATIONS) setShowViolationWarning(true);
      return next;
    });
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) registerViolation();
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () =>
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) registerViolation();
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, []);

  useEffect(() => {
    if (violationCount >= MAX_VIOLATIONS) handleSubmit(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [violationCount]);

  const currentQuestion = mockTest.questionBank[currentIndex];

  const selectOption = (optionIndex) => {
    setAnswers((prev) => {
      const next = [...prev];
      const wasMarked =
        next[currentIndex].status === "marked-for-review" ||
        next[currentIndex].status === "answered-marked";
      next[currentIndex] = {
        ...next[currentIndex],
        selectedIndex: optionIndex,
        status: wasMarked ? "answered-marked" : "answered",
      };
      return next;
    });
  };

  const goToQuestion = (index) => {
    setAnswers((prev) => {
      const next = [...prev];
      if (next[index].status === "not-visited") {
        next[index] = { ...next[index], status: "not-answered" };
      }
      return next;
    });
    setCurrentIndex(index);
  };

  const markForReview = () => {
    setAnswers((prev) => {
      const next = [...prev];
      const hasAnswer = next[currentIndex].selectedIndex !== null;
      next[currentIndex] = {
        ...next[currentIndex],
        status: hasAnswer ? "answered-marked" : "marked-for-review",
      };
      return next;
    });
    if (currentIndex < totalQuestions - 1) goToQuestion(currentIndex + 1);
  };

  const clearResponse = () => {
    setAnswers((prev) => {
      const next = [...prev];
      next[currentIndex] = {
        ...next[currentIndex],
        selectedIndex: null,
        status: "not-answered",
      };
      return next;
    });
  };

  const handleSubmit = async (isAutoSubmit = false) => {
    if (submitting) return;
    setSubmitting(true);

    const timeTakenSeconds = Math.round((Date.now() - startTimeRef) / 1000);
    const payload = answers.map((a, i) => ({
      questionIndex: i,
      selectedIndex: a.selectedIndex,
      status: a.status,
    }));

    try {
      const res = await submitMockTestAttempt(mockTest._id, {
        answers: payload,
        timeTakenSeconds,
        violationCount,
        autoSubmitted: isAutoSubmit,
      });
      if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen().catch(() => {});
      }
      onSubmitted(res.data);
    } catch (err) {
      console.error("Failed to submit mock test:", err);
      setSubmitting(false);
    }
  };

  const formatTime = (secs) => {
    const m = Math.floor(secs / 60)
      .toString()
      .padStart(2, "0");
    const s = (secs % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  const statusCounts = answers.reduce((acc, a) => {
    acc[a.status] = (acc[a.status] || 0) + 1;
    return acc;
  }, {});

  return createPortal(
    <div className="lh-mocktestPlayer" onClick={(e) => e.stopPropagation()}>
      <div className="lh-mocktestHeader">
        <span className="lh-mocktestTitle">{mockTest.title}</span>
        <div className="lh-mocktestHeaderRight">
          <span
            className={`lh-mocktestTimer ${secondsLeft <= 60 ? "lh-mocktestTimer--danger" : ""}`}
          >
            ⏱ {formatTime(secondsLeft)}
          </span>
          <button
            className="lh-paletteToggleBtn"
            onClick={() => setShowPaletteMobile((v) => !v)}
          >
            📋 Questions
          </button>
        </div>
      </div>

      <div className="lh-mocktestLayout">
        <div className="lh-mocktestMain">
          <div className="lh-mocktestBody">
            <div className="lh-quizQuestion">
              <p className="lh-mocktestQCounter">
                Question {currentIndex + 1} of {totalQuestions}
              </p>
              <p className="lh-quizQuestionText">
                {currentQuestion.questionText}
              </p>
              <div className="lh-quizOptions">
                {currentQuestion.options.map((opt, i) => (
                  <button
                    key={i}
                    className={`lh-quizOption ${answers[currentIndex].selectedIndex === i ? "lh-quizOption--selected" : ""}`}
                    onClick={() => selectOption(i)}
                  >
                    <span className="lh-quizOptionLetter">
                      {String.fromCharCode(65 + i)}
                    </span>
                    <span>{opt}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="lh-mocktestFooter">
            <div className="lh-mocktestFooterLeft">
              <button className="lh-btnGhost" onClick={clearResponse}>
                Clear Response
              </button>
              <button className="lh-btnGhost" onClick={markForReview}>
                Mark for Review & Next
              </button>
            </div>
            <div className="lh-mocktestFooterRight">
              <button
                className="lh-btnGhost"
                disabled={currentIndex === 0}
                onClick={() => goToQuestion(currentIndex - 1)}
              >
                Previous
              </button>
              {currentIndex === totalQuestions - 1 ? (
                <button
                  className="lh-btnPrimary"
                  disabled={submitting}
                  onClick={() => handleSubmit(false)}
                >
                  {submitting ? "Submitting..." : "Submit Test"}
                </button>
              ) : (
                <button
                  className="lh-btnPrimary"
                  onClick={() => goToQuestion(currentIndex + 1)}
                >
                  Next
                </button>
              )}
            </div>
          </div>
        </div>

        <div
          className={`lh-mocktestPalette ${showPaletteMobile ? "lh-mocktestPalette--open" : ""}`}
        >
          <div className="lh-paletteMobileHeader">
            <span>Questions</span>
            <button
              className="lh-closeBtn"
              onClick={() => setShowPaletteMobile(false)}
              aria-label="Close"
            >
              ✕
            </button>
          </div>
          <div className="lh-paletteLegend">
            <span>
              <i className="lh-dot lh-dot--answered" /> Answered (
              {statusCounts.answered || 0})
            </span>
            <span>
              <i className="lh-dot lh-dot--notanswered" /> Not Answered (
              {statusCounts["not-answered"] || 0})
            </span>
            <span>
              <i className="lh-dot lh-dot--review" /> Marked (
              {(statusCounts["marked-for-review"] || 0) +
                (statusCounts["answered-marked"] || 0)}
              )
            </span>
            <span>
              <i className="lh-dot lh-dot--notvisited" /> Not Visited (
              {statusCounts["not-visited"] || 0})
            </span>
          </div>
          <div className="lh-paletteGrid">
            {answers.map((a, i) => (
              <button
                key={i}
                className={`lh-paletteBtn lh-paletteBtn--${a.status} ${i === currentIndex ? "lh-paletteBtn--current" : ""}`}
                onClick={() => {
                  goToQuestion(i);
                  setShowPaletteMobile(false);
                }}
              >
                {i + 1}
              </button>
            ))}
          </div>
          <button
            className="lh-btnPrimary lh-paletteSubmit"
            disabled={submitting}
            onClick={() => handleSubmit(false)}
          >
            {submitting ? "Submitting..." : "Submit Test"}
          </button>
        </div>
      </div>

      {showViolationWarning && (
        <div className="lh-confirmBackdrop">
          <div className="lh-confirmBox">
            <div className="lh-confirmIcon">🚫</div>
            <h3 className="lh-confirmTitle">Violation Detected</h3>
            <p className="lh-confirmText">
              You exited fullscreen or switched tabs. This is violation{" "}
              {violationCount} of {MAX_VIOLATIONS}. Your test will auto-submit
              if this happens {MAX_VIOLATIONS - violationCount} more time(s).
            </p>
            <div className="lh-confirmActions">
              <button
                className="lh-btnPrimary"
                onClick={() => {
                  setShowViolationWarning(false);
                  const el = document.documentElement;
                  if (el.requestFullscreen)
                    el.requestFullscreen().catch(() => {});
                }}
              >
                Return to Fullscreen
              </button>
            </div>
          </div>
        </div>
      )}
    </div>,
    document.body,
  );
}
function MockTestResults({ mockTest, result, onClose }) {
  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, []);

  const allottedSeconds = mockTest.duration * 60;
  const timeUsedPct = Math.min(
    100,
    Math.round((result.timeTakenSeconds / allottedSeconds) * 100),
  );
  const minutesUsed = Math.floor(result.timeTakenSeconds / 60);
  const secondsUsed = result.timeTakenSeconds % 60;

  const speedLabel =
    timeUsedPct <= 60
      ? "Fast"
      : timeUsedPct <= 90
        ? "Moderate"
        : "Slow — close to time limit";

  return createPortal(
    <div className="lh-modalBackdrop lh-readerBackdrop" onClick={onClose}>
      <div
        className="lh-modal lh-readerModal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="lh-modalHeader">
          <div className="lh-modalMeta">
            <h2 className="lh-modalTitle">
              {mockTest.title} — Detailed Analysis
            </h2>
            {result.autoSubmitted && (
              <p
                className="lh-modalDesc"
                style={{ color: "var(--color-danger-light)" }}
              >
                ⚠ Auto-submitted due to {result.violationCount} rule
                violation(s)
              </p>
            )}
          </div>
          <button className="lh-closeBtn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        <div className="lh-readerContent">
          <div className="lh-quizResults">
            <div className="lh-scoreCircle">
              <span className="lh-scoreCirclePct">
                {result.scoredMarks} / {result.totalMarks}
              </span>
              <span className="lh-scoreCircleLabel">Total Score</span>
            </div>

            <div className="lh-analysisStats">
              <div className="lh-analysisStat lh-analysisStat--correct">
                <span className="lh-analysisStatValue">
                  {result.correctCount}
                </span>
                <span className="lh-analysisStatLabel">Correct</span>
              </div>
              <div className="lh-analysisStat lh-analysisStat--wrong">
                <span className="lh-analysisStatValue">
                  {result.wrongCount}
                </span>
                <span className="lh-analysisStatLabel">Wrong</span>
              </div>
              <div className="lh-analysisStat lh-analysisStat--skipped">
                <span className="lh-analysisStatValue">
                  {result.unattemptedCount}
                </span>
                <span className="lh-analysisStatLabel">Unattempted</span>
              </div>
              <div className="lh-analysisStat">
                <span className="lh-analysisStatValue">{result.accuracy}%</span>
                <span className="lh-analysisStatLabel">Accuracy</span>
              </div>
            </div>

            <div className="lh-speedCard">
              <div className="lh-speedCardHeader">
                <span>Time Used</span>
                <span>
                  {minutesUsed}m {secondsUsed}s / {mockTest.duration}m (
                  {speedLabel})
                </span>
              </div>
              <div className="lh-barTrack">
                <div
                  className="lh-barFill"
                  style={{
                    width: `${timeUsedPct}%`,
                    background:
                      timeUsedPct > 90
                        ? "var(--color-danger-light)"
                        : undefined,
                  }}
                />
              </div>
            </div>

            <h3 className="lh-instructionHeading">
              Question-by-Question Review
            </h3>
            <div className="lh-resultsList">
              {result.results.map((r, i) => (
                <div
                  key={i}
                  className={`lh-resultRow ${
                    !r.isAttempted
                      ? "lh-resultRow--skipped"
                      : r.isCorrect
                        ? "lh-resultRow--correct"
                        : "lh-resultRow--wrong"
                  }`}
                >
                  <span className="lh-resultIcon">
                    {!r.isAttempted ? "—" : r.isCorrect ? "✓" : "✕"}
                  </span>
                  <div>
                    <p className="lh-resultQuestion">
                      Q{i + 1}. {r.questionText}
                    </p>
                    {!r.isAttempted ? (
                      <p className="lh-resultAnswer">
                        Not attempted · Correct answer:{" "}
                        {mockTest.questionBank[i].options[r.correctAnswerIndex]}
                      </p>
                    ) : !r.isCorrect ? (
                      <p className="lh-resultAnswer">
                        Your answer:{" "}
                        {mockTest.questionBank[i].options[r.selectedIndex]} ·
                        Correct:{" "}
                        {mockTest.questionBank[i].options[r.correctAnswerIndex]}{" "}
                        · {r.marksAwarded} marks
                      </p>
                    ) : (
                      <p className="lh-resultAnswer">+{r.marksAwarded} marks</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="lh-readerFooter">
          <button className="lh-btnPrimary" onClick={onClose}>
            Back to Modules
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
// ─── Subject detail modal ───────────────────────────────────────────────────────
const TYPE_TO_TAB = {
  note: "notes",
  pdf: "pdfs",
  resource: "resources",
  quiz: "quizzes",
  mcq: "mcqs",
  interviewQuestion: "interviewQuestions",
  mockTest: "mockTests",
  video: "videos",
};

function SubjectModal({ subject, onClose, pendingTarget,onTargetHandled  }) {
  const [activeTab, setActiveTab] = useState("notes");
  const [content, setContent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [completedIds, setCompletedIds] = useState([]);
  const totalNotes = content?.notes?.length || 0;
  const doneNotes =
    content?.notes?.filter((n) => completedIds.includes(n._id)).length || 0;

  const quizzesAndMcqs = [
    ...(content?.quizzes || []),
    ...(content?.mcqs || []),
  ];
  const totalQuizItems = quizzesAndMcqs.length;
  const doneQuizItems = quizzesAndMcqs.filter((q) => q.userAttempts > 0).length;

  const totalTests = content?.mockTests?.length || 0;
  const doneTests =
    content?.mockTests?.filter((t) => t.userAttempts > 0).length || 0;

  const totalItems = totalNotes + totalQuizItems + totalTests;
  const doneItems = doneNotes + doneQuizItems + doneTests;
  const liveProgressPct =
    totalItems > 0 ? Math.round((doneItems / totalItems) * 100) : 0;

  const [openNote, setOpenNote] = useState(null);
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [pendingMockTest, setPendingMockTest] = useState(null); // instructions screen
  const [activeMockTest, setActiveMockTest] = useState(null); // actual test in progress
  const [mockTestResult, setMockTestResult] = useState(null); // { test, result }
    const track = (item) => {
    recordVisit({ subject: subject.id, contentId: item?._id }).catch(() => {});
  };
  useEffect(() => {
    track();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subject.id]);
  const fetchContent = async () => {
    setLoading(true);
    try {
      const [contentRes, progressRes] = await Promise.all([
        getContentBySubject(subject.id),
        getProgressForSubject(subject.id),
      ]);
      setContent(contentRes.data.content);
      setCompletedIds(progressRes.data.completedIds);
    } catch (err) {
      console.error("Failed to fetch content:", err);
      setContent({
        notes: [],
        pdfs: [],
        resources: [],
        quizzes: [],
        mcqs: [],
        interviewQuestions: [],
              mockTests: [],
        videos: [],
      });
    } finally {
      setLoading(false);
    }
  };
    useEffect(() => {
    fetchContent();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subject.id]);

    useEffect(() => {
    if (!pendingTarget || !content) return;

    const { contentId, type } = pendingTarget;
    onTargetHandled?.(); // one-shot: only ever run this once

    const tabKey = TYPE_TO_TAB[type];
    if (!tabKey || !content[tabKey]) return;
    const item = content[tabKey].find((i) => i._id === contentId);
    if (!item) return;

    setActiveTab(tabKey);
    // notes open directly; quizzes, tests, videos etc. just land on their tab
    if (type === "note") setOpenNote(item);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [content, pendingTarget]);

  const handleToggleRead = async (contentId) => {
    // Optimistic update — change the UI instantly, before the server responds
    setCompletedIds((prev) =>
      prev.includes(contentId)
        ? prev.filter((id) => id !== contentId)
        : [...prev, contentId],
    );
    try {
      await toggleProgress(contentId);
    } catch (err) {
      console.error("Failed to toggle progress:", err);
      // Revert on failure
      setCompletedIds((prev) =>
        prev.includes(contentId)
          ? prev.filter((id) => id !== contentId)
          : [...prev, contentId],
      );
    }
  };

  // Lock background scroll while modal is open
  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, []);

  return createPortal(
    <div className="lh-modalBackdrop lh-readerBackdrop" onClick={onClose}>
      <div
        className="lh-modal lh-readerModal"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="lh-modalHeader">
          <div
            className={`lh-iconBadge lh-iconBadge--${subject.accent} lh-iconBadge--md`}
          >
            <span className="lh-iconEmoji">{subject.icon}</span>
          </div>
          <div className="lh-modalMeta">
            <h2 className="lh-modalTitle">{subject.name}</h2>
            <p className="lh-modalDesc">{subject.desc}</p>
          </div>
          <button className="lh-closeBtn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        {/* Progress bar — calculated live from actual notes + completed count */}
        <div className="lh-modalProgress">
          <div className="lh-barTrack">
            <div
              className="lh-barFill"
              style={{ width: `${liveProgressPct}%` }}
            />
          </div>
          <span className="lh-barPct">{liveProgressPct}% complete</span>
        </div>

        {/* Tab bar */}
        <div className="lh-tabBar" role="tablist">
          {TABS.map((t) => (
            <button
              key={t.key}
              role="tab"
              aria-selected={activeTab === t.key}
              className={`lh-tabItem ${activeTab === t.key ? "lh-tabItem--active" : ""}`}
              onClick={() => setActiveTab(t.key)}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <div className="lh-tabContent" role="tabpanel">
          {loading ? (
            <div className="lh-empty">
              <span className="lh-emptyIcon">⏳</span>
              <p className="lh-emptyText">Loading...</p>
            </div>
          ) : (
            <TabContent
              tab={activeTab}
              subject={{ ...subject, ...content }}
              completedIds={completedIds}
                            onOpenNote={(n) => {
                setOpenNote(n);
                track(n);
              }}
              onToggleRead={handleToggleRead}
              onStartQuiz={(q) => {
                setActiveQuiz(q);
                track(q);
              }}
              onStartMockTest={(t) => {
                setPendingMockTest(t);
                track(t);
              }}
              onPlayVideo={track}
            />
          )}
        </div>
      </div>
            {openNote && (
        <NoteReader
          note={openNote}
          allNotes={content?.notes || []}
          isDone={completedIds.includes(openNote._id)}
          onClose={() => setOpenNote(null)}
          onBack={() => setOpenNote(null)}
          onToggleRead={handleToggleRead}
          onNavigate={(n) => {
            setOpenNote(n);
            track(n);
          }}
        />
      )}
      {activeQuiz && (
        <QuizPlayer
          quiz={activeQuiz}
          onClose={() => {
            setActiveQuiz(null);
            fetchContent();
          }}
        />
      )}

      {pendingMockTest && (
        <MockTestInstructions
          mockTest={pendingMockTest}
          onClose={() => setPendingMockTest(null)}
          onStart={(test) => {
            setPendingMockTest(null);
            setActiveMockTest(test);
          }}
        />
      )}

      {/* activeMockTest player itself comes in Step 5/6 */}
      {activeMockTest && (
        <MockTestPlayer
          mockTest={activeMockTest}
          onExit={() => setActiveMockTest(null)}
          onSubmitted={(result) => {
            setMockTestResult({ test: activeMockTest, result });
            setActiveMockTest(null);
          }}
        />
      )}

      {mockTestResult && (
        <MockTestResults
          mockTest={mockTestResult.test}
          result={mockTestResult.result}
          onClose={() => {
            setMockTestResult(null);
            fetchContent();
          }}
        />
      )}
    </div>,
    document.body,
  );
       
}

// ─── Main page ──────────────────────────────────────────────────────────────────
const ACCENT_BY_COLOR = {
  yellow: "amber",
  orange: "orange",
  coral: "red",
  mint: "green",
  sky: "blue",
  pink: "pink",
};

const COURSE_ACCENT = {
  yellow: "amber",
  orange: "orange",
  coral: "red",
  mint: "green",
  sky: "blue",
  pink: "pink",
};

const LearningHubPage = () => {
  const location = useLocation();
    const navigate = useNavigate();
  const [courses, setCourses] = useState([]);
  const [progressMap, setProgressMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [busyId, setBusyId] = useState(null);
  const [modalSubject, setModalSubject] = useState(null);
  const [pendingTarget, setPendingTarget] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await getCourseCatalog();
        setCourses(res.data.courses || []);
      } catch (err) {
        console.error("Failed to load courses:", err);
        setError("Couldn't load courses. Check that the backend is running.");
      }
      try {
        const res = await getSubjectsSummary();
        const map = {};
        (res.data.summary || []).forEach((s) => {
          map[s.subject] = s.progressPercent;
        });
        setProgressMap(map);
      } catch (err) {
        console.error("Failed to fetch progress:", err);
      }
      setLoading(false);
    };
    load();
  }, []);

  const toSubject = (c) => ({
    id: c.slug,
    name: c.title,
    icon: c.icon || "📘",
    accent: COURSE_ACCENT[c.color] || "amber",
    desc: c.description || "",
    progress: progressMap[c.slug] ?? 0,
    moduleCount: c.stats?.modules ?? 0,
    quizCount: (c.stats?.quizzes ?? 0) + (c.stats?.mcqs ?? 0),
    testCount: c.stats?.tests ?? 0,
    loadingStats: false,
  });

  const handleEnroll = async (e, c) => {
    e.stopPropagation();
    setBusyId(c._id);
    try {
      await enrollCourse(c._id);
      setCourses((prev) =>
        prev.map((x) =>
          x._id === c._id
            ? { ...x, enrolled: true, studentCount: (x.studentCount || 0) + 1 }
            : x,
        ),
      );
    } catch (err) {
      console.error(err);
      setError("Couldn't enroll. Please try again.");
    }
    setBusyId(null);
  };

  const handleLeave = async (e, c) => {
    e.stopPropagation();
    if (!window.confirm(`Leave ${c.title}? You can re-join any time.`)) return;
    setBusyId(c._id);
    try {
      await unenrollCourse(c._id);
      setCourses((prev) =>
        prev.map((x) =>
          x._id === c._id
            ? {
                ...x,
                enrolled: false,
                studentCount: Math.max(0, (x.studentCount || 1) - 1),
              }
            : x,
        ),
      );
    } catch (err) {
      console.error(err);
      setError("Couldn't leave the course. Please try again.");
    }
    setBusyId(null);
  };

  // coming from a notification
  useEffect(() => {
    if (loading) return;
    const slug = location.state?.openCourse || location.state?.subject;
    if (!slug) return;
    const match = courses.find((c) => c.slug === slug && c.enrolled);
    if (match) {
      setModalSubject(toSubject(match));
      if (location.state?.contentId) {
        setPendingTarget({
          contentId: location.state.contentId,
          type: location.state.type,
        });
      }
    }
    // clear the link so refresh / back doesn't reopen it
    navigate(location.pathname, { replace: true, state: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state, loading]);
    

  const myCount = courses.filter((c) => c.enrolled).length;
  const visible = courses.filter((c) =>
    filter === "mine" ? c.enrolled : filter === "new" ? !c.enrolled : true,
  );

  return (
    <MainLayout>
      <div className="learningHubPage">
        <div className="learningHubPage__header">
          <h1 className="lh-pageTitle">Courses</h1>
          <p className="lh-pageSubtitle">
            Pick the courses you want. All free, enroll with one click.
          </p>
          <div className="lh-chipRow">
            {[
              ["all", `All (${courses.length})`],
              ["mine", `My courses (${myCount})`],
              ["new", `Not joined (${courses.length - myCount})`],
            ].map(([key, label]) => (
              <button
                key={key}
                className={`lh-chip ${filter === key ? "lh-chip--active" : ""}`}
                onClick={() => setFilter(key)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {error && <p className="lh-emptyHint">{error}</p>}

        {!loading && !error && visible.length === 0 ? (
          <div className="lh-empty">
            <span className="lh-emptyIcon">🌱</span>
            <p className="lh-emptyText">
              {filter === "mine"
                ? "You haven't joined any course yet"
                : "Nothing here"}
            </p>
            <p className="lh-emptyHint">
              {filter === "mine"
                ? "Go to the All tab and click Enroll. It's free!"
                : "No courses in this list."}
            </p>
          </div>
        ) : (
          <div className="lh-subjectGrid">
            {visible.map((c) => {
              const s = toSubject(c);
              const n = c.studentCount || 0;
              return (
                <div
                  key={c._id}
                  role="button"
                  tabIndex={0}
                  className={`lh-subjectCard lh-subjectCard--${s.accent}`}
                  onClick={() => c.enrolled && setModalSubject(s)}
                  onKeyDown={(e) =>
                    e.key === "Enter" && c.enrolled && setModalSubject(s)
                  }
                >
                  <div className="lh-cardTop">
                    <div className={`lh-iconBadge lh-iconBadge--${s.accent}`}>
                      <span className="lh-iconEmoji">{s.icon}</span>
                    </div>
                    {c.enrolled && (
                      <span className="lh-enrolledBadge">✓ Enrolled</span>
                    )}
                  </div>
                  <div className="lh-cardBody">
                    <h3 className="lh-subjectName">{s.name}</h3>
                    <p className="lh-subjectDesc">{s.desc}</p>
                    {c.enrolled && <ProgressBar pct={s.progress} />}
                    <div className="lh-statRow">
                      <span className="lh-stat">{s.moduleCount} Modules</span>
                      <span className="lh-statDot" />
                      <span className="lh-stat">{s.quizCount} Quizzes</span>
                      <span className="lh-statDot" />
                      <span className="lh-stat">{s.testCount} Tests</span>
                      <span className="lh-statDot" />
                      <span className="lh-stat">
                        {c.stats?.videos ?? 0} Videos
                      </span>
                    </div>
                    <p className="lh-studentCount">
                      👥 {n} {n === 1 ? "student" : "students"} enrolled
                    </p>
                    <div className="lh-cardActions">
                      {c.enrolled ? (
                        <>
                          <button
                            className="lh-btnPrimary"
                            onClick={(e) => {
                              e.stopPropagation();
                              setModalSubject(s);
                            }}
                          >
                            Open course
                          </button>
                          <button
                            className="lh-btnGhost"
                            disabled={busyId === c._id}
                            onClick={(e) => handleLeave(e, c)}
                          >
                            Leave
                          </button>
                        </>
                      ) : (
                        <button
                          className="lh-btnPrimary"
                          disabled={busyId === c._id}
                          onClick={(e) => handleEnroll(e, c)}
                        >
                          {busyId === c._id ? "Joining…" : "Enroll, it's free"}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

            {modalSubject && (
        <SubjectModal
          subject={modalSubject}
          pendingTarget={pendingTarget}
          onTargetHandled={() => setPendingTarget(null)}
          onClose={() => {
            setModalSubject(null);
            setPendingTarget(null);
          }}
        />
      )}
    </MainLayout>
  );
};

export default LearningHubPage;