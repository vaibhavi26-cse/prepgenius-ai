import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { getChallenges, updateChallengeStatus } from "../services/api";
import {
  ExternalLink,
  Search,
  ThumbsUp,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Flag,
  ClipboardList,
  Laptop2,
  Users,
  Building2,
  FileText,
  Download,
} from "lucide-react";
import MainLayout from "../layouts/MainLayout";
import {
  getDSATracker,
  updateDSAStatus,
  getResumeTemplates,
  getCompanyList,
  getCompanyQuestions,
  getInterviewStories,
  createInterviewStory,
  toggleStoryHelpful,
} from "../services/api";
import Dropdown from "../components/Dropdown";
import CodeRunner from "../components/placement/CodeRunner";
import { getRecommendedProblems, getDSAInsights } from "../services/api";
import DSASkillMap from "../components/placement/DSASkillMap";
import "../styles/PlacementHubPage.css";

const RESUME_TEMPLATES = [];

const COMPANIES = [
  {
    id: "google",
    name: "Google",
    logo: "🔍",
    rounds: {
      OA: ["Find median of two sorted arrays", "Design a rate limiter"],
      Technical: [
        "System design: YouTube at scale",
        "Behavioral: leadership conflict",
      ],
      HR: ["Why Google?", "Tell me about yourself"],
    },
  },
  {
    id: "amazon",
    name: "Amazon",
    logo: "📦",
    rounds: {
      OA: ["Minimum cost to connect ropes", "Spiral matrix print"],
      Technical: ["Design Amazon warehouse system", "LRU Cache implementation"],
      HR: ["Leadership principles walkthrough", "Customer obsession example"],
    },
  },
  {
    id: "microsoft",
    name: "Microsoft",
    logo: "🪟",
    rounds: {
      OA: ["Valid parentheses", "Clone graph"],
      Technical: ["Design OneDrive", "Serialize/deserialize binary tree"],
      HR: ["Growth mindset example", "Collaboration challenge"],
    },
  },
  {
    id: "flipkart",
    name: "Flipkart",
    logo: "🛒",
    rounds: {
      OA: ["Maximum subarray", "Implement HashMap"],
      Technical: ["Design flash sale system", "Find kth largest element"],
      HR: ["Handling pressure", "Team conflict resolution"],
    },
  },
];

const EXPERIENCES = [
  {
    id: 1,
    author: "Priya Sharma",
    college: "IIT Bombay",
    company: "Google",
    role: "SWE Intern",
    text: "The process was 3 rounds — OA, 2 technicals. DSA was heavy, focus on graphs and DP. Interviewers were really friendly and gave hints when stuck. Overall a great experience even though the bar is very high.",
    difficulty: "Hard",
    upvotes: 142,
    upvoted: false,
  },
  {
    id: 2,
    author: "Rahul Verma",
    college: "NIT Trichy",
    company: "Amazon",
    role: "SDE-1",
    text: "Four rounds over 2 days. Each round started with 2 LP questions before DSA. Make sure you know the leadership principles cold. The DSA was medium difficulty — linked lists and trees featured heavily.",
    difficulty: "Medium",
    upvotes: 98,
    upvoted: false,
  },
  {
    id: 3,
    author: "Ananya Singh",
    college: "BITS Pilani",
    company: "Microsoft",
    role: "SWE Intern",
    text: "Three technical rounds + HR. They focus a lot on problem-solving approach over optimal solution. Communicating your thought process clearly is more important than getting the perfect answer.",
    difficulty: "Medium",
    upvotes: 77,
    upvoted: false,
  },
];

const CHALLENGES = [
  {
    id: 1,
    title: "Maximum Sliding Window",
    points: 50,
    difficulty: "Hard",
    status: "Solved",
  },
  {
    id: 2,
    title: "Stock Buy Sell II",
    points: 30,
    difficulty: "Medium",
    status: "In Progress",
  },
  {
    id: 3,
    title: "Palindrome Partitioning",
    points: 50,
    difficulty: "Hard",
    status: "Not Started",
  },
  {
    id: 4,
    title: "Valid Sudoku",
    points: 30,
    difficulty: "Medium",
    status: "Solved",
  },
  {
    id: 5,
    title: "Binary Search Rotated Array",
    points: 20,
    difficulty: "Easy",
    status: "Solved",
  },
  {
    id: 6,
    title: "Meeting Rooms II",
    points: 30,
    difficulty: "Medium",
    status: "Not Started",
  },
];

const CHALLENGE_TABS = ["All", "Easy", "Medium", "Hard"];

// ─── Helpers ───────────────────────────────────────────────────────────────────

function MiniRing({ pct, size = 48, stroke = 4 }) {
  const r = (size - stroke * 2) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (pct / 100) * circ;
  return (
    <svg
      width={size}
      height={size}
      style={{ transform: "rotate(-90deg)", flexShrink: 0 }}
    >
      <defs>
        <linearGradient id={`mr-${pct}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="var(--color-purple)" />
          <stop offset="100%" stopColor="var(--color-cyan)" />
        </linearGradient>
      </defs>
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="rgba(255,255,255,0.08)"
        strokeWidth={stroke}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={`url(#mr-${pct})`}
        strokeWidth={stroke}
        strokeDasharray={circ}
        strokeDashoffset={offset}
        strokeLinecap="round"
        style={{ transition: "stroke-dashoffset 0.8s var(--ease-premium)" }}
      />
    </svg>
  );
}

function SectionHeader({ title, subtitle, action }) {
  return (
    <div className="ph-sectionHeader">
      <div>
        <h2 className="ph-sectionTitle">{title}</h2>
        {subtitle && <p className="ph-sectionSubtitle">{subtitle}</p>}
      </div>
      {action && <div className="ph-sectionAction">{action}</div>}
    </div>
  );
}

// ─── Scroll-reveal hook ────────────────────────────────────────────────────────
function useReveal() {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { threshold: 0.08 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return [ref, visible];
}

function RevealSection({ children }) {
  const [ref, visible] = useReveal();
  return (
    <div
      ref={ref}
      className={`ph-section ${visible ? "ph-section--visible" : ""}`}
    >
      {children}
    </div>
  );
}

// ─── DSA Sheet Tracker ─────────────────────────────────────────────────────────
function DSATracker() {
  const [diffFilter, setDiffFilter] = useState("All");
  const [topicFilter, setTopicFilter] = useState("All");
  const [topics, setTopics] = useState([]);

  const [loading, setLoading] = useState(true);
  const [topicOpen, setTopicOpen] = useState(false);
  const [reviseOnly, setReviseOnly] = useState(false);
  const [dropdownPos, setDropdownPos] = useState({ top: 0, left: 0, width: 0 });
  const dropRef = useRef(null);
  const topicBtnRef = useRef(null);
  const dropdownRef = useRef(null);

  useEffect(() => {
    let timeoutId = null;
    const handleMouseLeave = () => {
      timeoutId = setTimeout(() => setTopicOpen(false), 100);
    };
    const handleMouseEnter = () => {
      if (timeoutId) clearTimeout(timeoutId);
    };
    const closeOnScroll = (e) => {
      // If the scroll event comes from inside the dropdown menu, don't close it!
      if (dropdownEl && dropdownEl.contains(e.target)) return;
      setTopicOpen(false);
    };
    const triggerEl = dropRef.current;
    const dropdownEl = dropdownRef.current;
    if (triggerEl) {
      triggerEl.addEventListener("mouseleave", handleMouseLeave);
      triggerEl.addEventListener("mouseenter", handleMouseEnter);
    }
    if (dropdownEl) {
      dropdownEl.addEventListener("mouseleave", handleMouseLeave);
      dropdownEl.addEventListener("mouseenter", handleMouseEnter);
    }
    const clickHandler = (e) => {
      if (
        triggerEl &&
        !triggerEl.contains(e.target) &&
        dropdownEl &&
        !dropdownEl.contains(e.target)
      )
        setTopicOpen(false);
    };
    document.addEventListener("mousedown", clickHandler);
    window.addEventListener("scroll", closeOnScroll, true);
    return () => {
      if (timeoutId) clearTimeout(timeoutId);
      if (triggerEl) {
        triggerEl.removeEventListener("mouseleave", handleMouseLeave);
        triggerEl.removeEventListener("mouseenter", handleMouseEnter);
      }
      if (dropdownEl) {
        dropdownEl.removeEventListener("mouseleave", handleMouseLeave);
        dropdownEl.removeEventListener("mouseenter", handleMouseEnter);
      }
      document.removeEventListener("mousedown", clickHandler);
      window.removeEventListener("scroll", closeOnScroll, true);
    };
  }, [topicOpen]);

  useEffect(() => {
    getDSATracker()
      .then((res) => {
        setTopics(res.data.topics);
      })
      .catch((err) => console.error("Failed to load DSA tracker:", err))
      .finally(() => setLoading(false));
  }, []);

  const [runner, setRunner] = useState(null);
  const [reco, setReco] = useState({ method: "", problems: [] });
  useEffect(() => { getRecommendedProblems().then((r) => setReco(r.data)).catch(() => {}); }, []);
  const [insights, setInsights] = useState(null);
  const loadInsights = () => getDSAInsights().then((r) => setInsights(r.data)).catch(() => {});
  useEffect(() => { loadInsights(); }, []);
  const closeRunner = () => { setRunner(null); loadInsights(); };
  const markSolved = (problem) => {
    setTopics((prev) => prev.map((t) => ({ ...t, problems: t.problems.map((p) => (p._id === problem._id ? { ...p, status: "solved" } : p)) })));
    getRecommendedProblems().then((r) => setReco(r.data)).catch(() => {});
  };
  const openById = (id) => { const p = topics.flatMap((t) => t.problems).find((x) => x._id === id); if (p) setRunner(p); };
  const allProblems = topics.flatMap((t) => t.problems);
  const topicNames = ["All", ...topics.map((t) => t.module)];

  const updateStatus = (problem, newStatus) => {
    setTopics((prev) =>
      prev.map((t) => ({
        ...t,
        problems: t.problems.map((p) =>
          p._id === problem._id ? { ...p, status: newStatus } : p,
        ),
      })),
    );
    updateDSAStatus(problem._id, newStatus).catch((err) => {
      console.error("Failed to update status:", err);
    });
  };

  const toggleSolved = (problem) => {
    // problems with tests can only be marked solved by passing the tests in the editor
    if (problem.hasTests && problem.status !== "solved") { setRunner(problem); return; }
    updateStatus(
      problem,
      problem.status === "solved" ? "not-started" : "solved",
    );
  };

  const toggleRevise = (problem) => {
    updateStatus(
      problem,
      problem.status === "revise-later" ? "not-started" : "revise-later",
    );
  };

  const filtered = allProblems.filter((p) => {
    if (diffFilter !== "All" && p.difficulty !== diffFilter) return false;
    if (topicFilter !== "All" && p.module !== topicFilter) return false;
    if (reviseOnly && p.status !== "revise-later") return false;
    return true;
  });

  const reviseCount = allProblems.filter(
    (p) => p.status === "revise-later",
  ).length;

  const total = allProblems.length;
  const solvedCount = allProblems.filter((p) => p.status === "solved").length;
  const pct = total ? Math.round((solvedCount / total) * 100) : 0;

  if (loading) {
    return (
      <RevealSection>
        <div className="ph-card">
          <SectionHeader
            title="DSA Sheet Tracker"
            subtitle="Loading your progress…"
          />
        </div>
      </RevealSection>
    );
  }

  return (
    <RevealSection>
      <div className="ph-card">
        <SectionHeader
          title="DSA Sheet Tracker"
          subtitle={`${solvedCount}/${total} problems solved`}
          action={<span className="ph-statBadge">{pct}% Complete</span>}
        />
        <div className="ph-progressTrack">
          <div className="ph-progressFill" style={{ width: `${pct}%` }} />
        </div>

        <DSASkillMap
          data={insights}
          activeTopic={topicFilter}
          onPractice={(m) => { setTopicFilter(m); setTimeout(() => document.querySelector(".ph-filterRow")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50); }}
          onSolveNext={openById}
        />

        {reco.problems.length > 0 && (
          <div className="ph-recoBox">
            <h4>Try these next 🎯 <small>{reco.method === "tf-idf-similarity" ? "(similar to problems you found tricky)" : "(easy ones first, to build confidence)"}</small></h4>
            <div className="ph-recoItems">{reco.problems.map((r) => (<button key={r._id} onClick={() => openById(r._id)}>{r.title} · {r.difficulty}</button>))}</div>
          </div>
        )}
        {runner && (() => {
          // the next problem in the list that has tests and is not solved yet
          const i = allProblems.findIndex((x) => x._id === runner._id);
          const next = allProblems.slice(i + 1).find((x) => x.hasTests && x.status !== "solved");
          return <CodeRunner key={runner._id} problem={runner} onClose={closeRunner} onSolved={markSolved} onNext={next ? () => { loadInsights(); setRunner(next); } : null} />;
        })()}
        <div className="ph-filterRow">
          {["All", "Easy", "Medium", "Hard"].map((d) => (
            <button
              key={d}
              className={`ph-filterChip ph-filterChip--${d.toLowerCase()} ${diffFilter === d ? "ph-filterChip--active" : ""}`}
              onClick={() => setDiffFilter(d)}
            >
              {d}
            </button>
          ))}
          <button
            className={`ph-filterChip ${reviseOnly ? "ph-filterChip--active" : ""}`}
            onClick={() => setReviseOnly((r) => !r)}
            style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}
          >
            <Flag size={12} fill={reviseOnly ? "currentColor" : "none"} />
            Revise Later{reviseCount > 0 ? ` (${reviseCount})` : ""}
          </button>
          <select className="ph-select" value={topicFilter} onChange={(e) => setTopicFilter(e.target.value)} aria-label="Filter by topic">
            {topicNames.map((t) => (<option key={t} value={t}>{t === "All" ? "All topics" : t}</option>))}
          </select>

        </div>

        <p
          style={{
            fontSize: "12px",
            color: "rgba(255,255,255,0.4)",
            margin: "4px 0 12px",
          }}
        >
          <Flag
            size={11}
            style={{ verticalAlign: "-1px", marginRight: "4px" }}
          />
          Flag a problem to mark it for revision — filter by "Revise Later"
          above to see them all.
        </p>
        <div className="ph-problemList">
          {filtered.map((p) => {
            const isSolved = p.status === "solved";
            const isRevise = p.status === "revise-later";
            return (
              <div
                key={p._id}
                className={`ph-problemRow ${isSolved ? "ph-problemRow--solved" : ""}`}
              >
                <button
                  className={`ph-checkbox ${isSolved ? "ph-checkbox--checked" : ""}`}
                  onClick={() => toggleSolved(p)}
                  aria-label={isSolved ? "Mark unsolved" : "Mark solved"}
                >
                  {isSolved && <CheckCircle2 size={16} />}
                </button>
                <span className="ph-problemName">{p.title}</span>
                <span
                  className={`ph-diffChip ph-diffChip--${p.difficulty.toLowerCase()}`}
                >
                  {p.difficulty}
                </span>
                <span className="ph-topicTag">{p.module}</span>
                <button
                  onClick={() => toggleRevise(p)}
                  aria-label={
                    isRevise ? "Remove revise-later flag" : "Flag for revision"
                  }
                  title={isRevise ? "Marked for revision" : "Flag for revision"}
                  style={{
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    padding: "4px",
                    display: "flex",
                    alignItems: "center",
                    color: isRevise
                      ? "var(--color-amber, #f5a623)"
                      : "rgba(255,255,255,0.35)",
                  }}
                >
                  <Flag size={14} fill={isRevise ? "currentColor" : "none"} />
                </button>
                {p.hasTests ? (
                  <button className="ph-solveBtn" onClick={() => setRunner(p)}>{p.status === "solved" ? "Review" : "Solve"}</button>
                ) : p.url ? (
                  <a href={p.url} target="_blank" rel="noreferrer" className="ph-extLink" aria-label="Open problem link"><ExternalLink size={14} /></a>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </RevealSection>
  );
}

// ─── Resume Templates ──────────────────────────────────────────────────────────
function ResumeTemplates() {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getResumeTemplates()
      .then((res) => setTemplates(res.data.templates))
      .catch((err) => console.error("Failed to load resume templates:", err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <RevealSection>
      <div className="ph-card">
        <SectionHeader
          title="Resume Templates"
          subtitle="ATS-optimized formats built for tech roles"
        />
        {loading ? (
          <p className="ph-loadingText">Loading templates…</p>
        ) : templates.length === 0 ? (
          <p className="ph-loadingText">No templates available yet.</p>
        ) : (
          <div className="ph-resumeGrid">
            {templates.map((t) => (
              <div key={t._id} className="ph-resumeCard">
                <div className="ph-resumePreview">
                  {t.previewUrl ? (
                    <img
                      src={t.previewUrl}
                      alt={t.title}
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                        borderRadius: "inherit",
                      }}
                    />
                  ) : (
                    <div className="ph-resumeMock">
                      <div className="ph-resumeMock__header" />
                      <div className="ph-resumeMock__line ph-resumeMock__line--wide" />
                      <div className="ph-resumeMock__line" />
                    </div>
                  )}
                  <div className="ph-resumeOverlay">
                    <a
                      href={t.url}
                      target="_blank"
                      rel="noreferrer"
                      className="ph-resumeBtn"
                    >
                      Use Template
                    </a>
                  </div>
                </div>
                <p className="ph-resumeName">{t.title}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </RevealSection>
  );
}

// ─── Company-wise Questions ────────────────────────────────────────────────────
const ROUND_META = {
  OA: { icon: ClipboardList, color: "#a482f3" },
  Technical: { icon: Laptop2, color: "#1f9fb3" },
  HR: { icon: Users, color: "#f5a623" },
};

function CompanyQuestions() {
  const [search, setSearch] = useState("");
  const [allCompanies, setAllCompanies] = useState([]);
  const [selected, setSelected] = useState(null);
  const [grouped, setGrouped] = useState(null);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);

  useEffect(() => {
    getCompanyList()
      .then((res) => {
        const list = res.data?.companies || [];
        setAllCompanies(list);
        if (list.length > 0) setSelected(list[0]);
      })
      .catch((err) => console.error("Failed to load companies:", err))
      .finally(() => setLoadingList(false));
  }, []);

  useEffect(() => {
    if (!selected) return;
    setLoadingDetail(true);
    getCompanyQuestions(selected)
      .then((res) =>
        setGrouped(res.data?.grouped || { OA: [], Technical: [], HR: [] }),
      )
      .catch((err) => console.error("Failed to load questions:", err))
      .finally(() => setLoadingDetail(false));
  }, [selected]);

  const filtered = search
    ? allCompanies.filter((c) => c.toLowerCase().includes(search.toLowerCase()))
    : allCompanies;

  const totalFiles = grouped
    ? (grouped.OA?.length || 0) +
      (grouped.Technical?.length || 0) +
      (grouped.HR?.length || 0)
    : 0;

  return (
    <RevealSection>
      <div className="ph-card">
        <SectionHeader
          title="Company-wise Questions"
          subtitle="Curated question sets from real interview rounds"
        />
        <div className="ph-searchWrap">
          <Search size={16} className="ph-searchIcon" />
          <input
            className="ph-searchInput"
            placeholder="Search companies…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {loadingList ? (
          <p className="ph-loadingText">Loading companies…</p>
        ) : filtered.length === 0 ? (
          <p className="ph-loadingText">No companies found yet.</p>
        ) : (
          <div className="ph-companyGrid">
            {filtered.map((c) => (
              <button
                key={c}
                className={`ph-companyChip ${selected === c ? "ph-companyChip--active" : ""}`}
                onClick={() => setSelected(c)}
              >
                <Building2 size={14} style={{ opacity: 0.7 }} />
                <span>{c}</span>
              </button>
            ))}
          </div>
        )}

        {selected && (
          <div className="ph-companyDetailCard">
            <div className="ph-companyDetailHeader">
              <div className="ph-companyDetailIdentity">
                <div className="ph-companyDetailIcon">
                  <Building2 size={18} color="#fff" />
                </div>
                <div>
                  <h3 className="ph-companyDetailTitle">{selected}</h3>
                  <p className="ph-companyDetailSubtitle">
                    Interview Questions
                  </p>
                </div>
              </div>
              {!loadingDetail && (
                <span className="ph-companyDetailCount">
                  {totalFiles} file{totalFiles !== 1 ? "s" : ""} total
                </span>
              )}
            </div>

            {loadingDetail ? (
              <p className="ph-loadingText">Loading…</p>
            ) : (
              ["OA", "Technical", "HR"].map((round) => {
                const files = grouped?.[round] || [];
                const meta = ROUND_META[round];
                const RoundIcon = meta.icon;
                return (
                  <div key={round} className="ph-roundBlock">
                    <div className="ph-roundBlockHeader">
                      <RoundIcon size={15} color={meta.color} />
                      <span
                        className="ph-roundBlockLabel"
                        style={{ color: meta.color }}
                      >
                        {round}
                      </span>
                    </div>
                    {files.length === 0 ? (
                      <p className="ph-roundEmpty">
                        No files uploaded for this round yet.
                      </p>
                    ) : (
                      files.map((f) => (
                        <div
                          key={f._id}
                          className="ph-fileRow"
                          style={{ border: `1px solid ${meta.color}22` }}
                        >
                          <div className="ph-fileRow__info">
                            <FileText
                              size={16}
                              color={meta.color}
                              style={{ flexShrink: 0 }}
                            />
                            <span className="ph-fileRow__title">{f.title}</span>
                          </div>
                          <a
                            href={f.url}
                            target="_blank"
                            rel="noreferrer"
                            className="ph-fileRow__download"
                            style={{
                              background: `linear-gradient(135deg, ${meta.color}, var(--color-purple))`,
                            }}
                          >
                            <Download size={13} />
                            Download
                          </a>
                        </div>
                      ))
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </RevealSection>
  );
}
// ─── Interview Experience ──────────────────────────────────────────────────────
function InterviewExperiences() {
  const [stories, setStories] = useState([]);
  const [userId, setUserId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState({});
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    company: "",
    role: "",
    difficulty: "Medium",
    story: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const loadStories = () => {
    setLoading(true);
    getInterviewStories()
      .then((res) => {
        setStories(res.data.stories);
        setUserId(res.data.userId);
      })
      .catch((err) => console.error("Failed to load interview stories:", err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadStories();
  }, []);

  const toggleHelpful = (id) => {
    // optimistic update
    setStories((prev) =>
      prev.map((s) => {
        if (s._id !== id) return s;
        const voted = s.helpfulBy?.includes(userId);
        return {
          ...s,
          helpfulBy: voted
            ? s.helpfulBy.filter((u) => u !== userId)
            : [...(s.helpfulBy || []), userId],
          helpfulCount: voted ? s.helpfulCount - 1 : s.helpfulCount + 1,
        };
      }),
    );
    toggleStoryHelpful(id).catch((err) => {
      console.error("Failed to toggle helpful:", err);
      loadStories(); // revert to server truth if it failed
    });
  };

  const handleFormChange = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    if (!form.company.trim() || !form.role.trim() || !form.story.trim()) {
      setFormError("Company, role, and story are required.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await createInterviewStory(form);
      setStories((prev) => [res.data.story, ...prev]);
      setForm({ company: "", role: "", difficulty: "Medium", story: "" });
      setShowForm(false);
    } catch (err) {
      setFormError(
        err.response?.data?.message || "Failed to submit your story.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <RevealSection>
      <div className="ph-card">
        <SectionHeader
          title="Interview Experiences"
          subtitle="Real stories from students who cracked it"
          action={
            <button
              className="ph-viewAll"
              onClick={() => setShowForm((s) => !s)}
            >
              {showForm ? "Cancel" : "+ Share yours"}
            </button>
          }
        />

        {showForm && (
          <form onSubmit={handleSubmit} className="ph-inlineForm">
            {formError && <p className="ph-inlineForm__error">{formError}</p>}
            <div className="ph-inlineForm__row">
              <input
                className="ph-searchInput ph-inlineForm__field"
                placeholder="Company (e.g. Google)"
                value={form.company}
                onChange={handleFormChange("company")}
              />
              <input
                className="ph-searchInput ph-inlineForm__field"
                placeholder="Role (e.g. SWE Intern)"
                value={form.role}
                onChange={handleFormChange("role")}
              />
              <div className="ph-inlineForm__dropdownWrap">
                <Dropdown
                  value={form.difficulty}
                  onChange={(val) =>
                    setForm((f) => ({ ...f, difficulty: val }))
                  }
                  options={[
                    { value: "Easy", label: "Easy" },
                    { value: "Medium", label: "Medium" },
                    { value: "Hard", label: "Hard" },
                  ]}
                />
              </div>
            </div>
            <textarea
              className="ph-searchInput ph-inlineForm__textarea"
              placeholder="Share your interview experience — rounds, questions, what helped you..."
              value={form.story}
              onChange={handleFormChange("story")}
            />
            <button
              type="submit"
              disabled={submitting}
              className="ph-inlineForm__submit"
            >
              {submitting ? "Posting..." : "Post Story"}
            </button>
          </form>
        )}

        {loading ? (
          <p className="ph-loadingText">Loading stories…</p>
        ) : stories.length === 0 ? (
          <p className="ph-loadingText">
            No stories yet — be the first to share yours!
          </p>
        ) : (
          <div className="ph-expFeed">
            {stories.map((exp) => {
              const voted = exp.helpfulBy?.includes(userId);
              const isLong = exp.story.length > 130;
              return (
                <div key={exp._id} className="ph-expCard">
                  <div className="ph-expCardHeader">
                    <div>
                      <p className="ph-expAuthor">{exp.name}</p>
                      <p className="ph-expCollege">{exp.college || ""}</p>
                    </div>
                    <span className="ph-roleBadge">
                      {exp.company} · {exp.role}
                    </span>
                  </div>
                  <p className="ph-expText">
                    {expanded[exp._id] || !isLong
                      ? exp.story
                      : `${exp.story.slice(0, 130)}…`}
                  </p>
                  {isLong && (
                    <button
                      className="ph-readMore"
                      onClick={() =>
                        setExpanded((prev) => ({
                          ...prev,
                          [exp._id]: !prev[exp._id],
                        }))
                      }
                    >
                      {expanded[exp._id] ? "Show less" : "Read more"}
                    </button>
                  )}
                  <div className="ph-expFooter">
                    <span
                      className={`ph-diffChip ph-diffChip--${exp.difficulty.toLowerCase()}`}
                    >
                      {exp.difficulty}
                    </span>
                    <button
                      className={`ph-upvoteBtn ${voted ? "ph-upvoteBtn--active" : ""}`}
                      onClick={() => toggleHelpful(exp._id)}
                      aria-label="Mark as helpful"
                    >
                      <ThumbsUp size={14} />
                      <span>{exp.helpfulCount} helpful</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </RevealSection>
  );
}
// ─── Coding Challenges ─────────────────────────────────────────────────────────
function CodingChallenges() {
  const [activeTab, setActiveTab] = useState("All");
  const [challenges, setChallenges] = useState([]);
  const [streak, setStreak] = useState(0);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [runner, setRunner] = useState(null);

  const load = () => {
    setLoading(true);
    getChallenges()
      .then((res) => {
        setChallenges(res.data.challenges);
        setStreak(res.data.streak || 0);
      })
      .catch((err) => console.error("Failed to load challenges:", err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const setStatus = async (challenge, status) => {
    setUpdatingId(challenge._id);
    setChallenges((prev) =>
      prev.map((c) => (c._id === challenge._id ? { ...c, status } : c)),
    );
    try {
      await updateChallengeStatus(challenge._id, status);
      if (status === "solved") load(); // refresh streak after a solve
    } catch (err) {
      console.error("Failed to update challenge status:", err);
      load();
    } finally {
      setUpdatingId(null);
    }
  };

  const handleAction = (c) => {
    if (c.hasTests) { setRunner(c); return; }
    if (c.url) window.open(c.url, "_blank", "noreferrer");
    if (c.status === "not-started") setStatus(c, "in-progress");
  };

  const filtered = challenges.filter(
    (c) => activeTab === "All" || c.difficulty === activeTab,
  );

  return (
    <RevealSection>
      {runner && (() => {
        const i = filtered.findIndex((x) => x._id === runner._id);
        const next = filtered.slice(i + 1).find((x) => x.hasTests && x.status !== "solved");
        return <CodeRunner key={runner._id} problem={runner} onClose={() => setRunner(null)} onSolved={() => load()} onNext={next ? () => { load(); setRunner(next); } : null} />;
      })()}
      <div className="ph-card">
        <SectionHeader
          title="Coding Challenges"
          subtitle="Daily & weekly problems to keep your skills sharp"
          action={
            streak > 0 && (
              <span className="ph-statBadge ph-statBadge--amber">
                🔥 {streak}-day streak
              </span>
            )
          }
        />
        <div className="ph-tabBar">
          {CHALLENGE_TABS.map((tab) => (
            <button
              key={tab}
              className={`ph-tabItem ${activeTab === tab ? "ph-tabItem--active" : ""}`}
              onClick={() => setActiveTab(tab)}
            >
              {tab}
            </button>
          ))}
        </div>

        {loading ? (
          <p className="ph-loadingText">Loading challenges…</p>
        ) : filtered.length === 0 ? (
          <p className="ph-loadingText">No challenges added yet.</p>
        ) : (
          <div className="ph-challengeList">
            {filtered.map((c) => {
              const isSolved = c.status === "solved";
              const isInProgress = c.status === "in-progress";
              return (
                <div key={c._id} className="ph-challengeRow">
                  <span className="ph-challengeTitle">{c.title}</span>
                  <span
                    className={`ph-diffChip ph-diffChip--${c.difficulty.toLowerCase()}`}
                  >
                    {c.difficulty}
                  </span>
                  <span className="ph-pointsBadge">+{c.points || 20} pts</span>
                  <span
                    className={`ph-statusDot ph-statusDot--${(c.status || "notstarted").replace("-", "")}`}
                    aria-hidden="true"
                  />
                  <span
                    className={`ph-statusLabel ph-statusLabel--${(c.status || "notstarted").replace("-", "")}`}
                  >
                    {isSolved
                      ? "Solved"
                      : isInProgress
                        ? "In Progress"
                        : "Not Started"}
                  </span>

                  {isSolved ? (
                    <button
                      className="ph-challengeBtn"
                      onClick={() => handleAction(c)}
                    >
                      Review
                    </button>
                  ) : isInProgress ? (
                    <div style={{ display: "flex", gap: "6px" }}>
                      <button
                        className="ph-challengeBtn"
                        onClick={() => handleAction(c)}
                      >
                        Continue
                      </button>
                      <button
                        className="ph-challengeBtn ph-challengeBtn--success"
                        disabled={updatingId === c._id}
                        onClick={() => setStatus(c, "solved")}
                      >
                        ✓ Solved
                      </button>
                    </div>
                  ) : (
                    <button
                      className="ph-challengeBtn"
                      onClick={() => handleAction(c)}
                    >
                      Start
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </RevealSection>
  );
}
// ─── Main Page ─────────────────────────────────────────────────────────────────
//
const PlacementHubPage = () => {
  // Default to showing the DSA Tracker first
  const [activeSection, setActiveSection] = useState("dsa");

  const sections = [
    { id: "dsa", name: "DSA Tracker", icon: "📈" },
    { id: "resume", name: "Resume Templates", icon: "📄" },
    { id: "company", name: "Company Questions", icon: "🔍" },
    { id: "interview", name: "Interview Stories", icon: "💬" },

    { id: "challenges", name: "Coding Challenges", icon: "⚔️" },
  ];

  return (
    <MainLayout>
      <div className="placementHubPage">
        <div
          className="placementHubPage__header"
          style={{ marginBottom: "24px" }}
        >
          <h1 className="heading">Placement Hub</h1>
          <p className="text-secondary">
            Everything you need to land your dream role — in one place.
          </p>
        </div>

        {/* Section Navigation Cards */}
        <div className="ph-navGrid">
          {sections.map((s) => {
            const isActive = activeSection === s.id;
            return (
              <button
                key={s.id}
                onClick={() => setActiveSection(s.id)}
                className={`ph-navCard ${isActive ? "ph-navCard--active" : ""}`}
              >
                <span className="ph-navCard__icon">{s.icon}</span>
                <span className="ph-navCard__label">{s.name}</span>
              </button>
            );
          })}
        </div>

        {/* Render ONLY the selected active card content */}
        <div className="placementHubPage__sections">
          {activeSection === "dsa" && <DSATracker />}
          {activeSection === "resume" && <ResumeTemplates />}
          {activeSection === "company" && <CompanyQuestions />}
          {activeSection === "interview" && <InterviewExperiences />}
          {activeSection === "challenges" && <CodingChallenges />}
        </div>
      </div>
    </MainLayout>
  );
};

export default PlacementHubPage;
