import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  MdMenuBook,
  MdQuiz,
  MdRecordVoiceOver,
  MdDescription,
  MdYard,
  MdForum,
  MdEventNote,
  MdInsights,
  MdArrowForward,
  MdCheckCircle,
  MdExpandMore,
  MdMenu,
  MdClose,
  MdSchool,
  MdCastForEducation,
  MdAdminPanelSettings,
} from "react-icons/md";
import Logo from "../components/common/Logo";
import Hero3D from "../components/landing/Hero3D";
import { Reveal, TiltCard, PageFade } from "../components/landing/motion";
import { getPublicStats } from "../services/api";
import "../styles/landing.css";

const FEATURES = [
  { icon: <MdMenuBook />, title: "Structured Courses", text: "Subject-wise notes, videos and PDFs published by your faculty, organised into clear learning paths." },
  { icon: <MdQuiz />, title: "Practice & Mock Tests", text: "Topic quizzes, timed mock tests and skill games with an admin-curated question bank." },
  { icon: <MdRecordVoiceOver />, title: "AI Mock Interview", text: "Answer interview questions by voice or text and get structured feedback on every answer." },
  { icon: <MdDescription />, title: "Resume Analyzer", text: "Upload your resume, compare it with a job description and see the exact skills you are missing." },
  { icon: <MdYard />, title: "Mistake Garden", text: "Every wrong answer becomes a revision card, resurfaced on a spaced-repetition schedule until you master it." },
  { icon: <MdForum />, title: "Doubt Support", text: "Ask a doubt and get help from the faculty who teach the course and from peer mentors they nominate." },
  { icon: <MdEventNote />, title: "Personal Study Plan", text: "A week-by-week plan built from your goal, available hours and the topics you are weakest in." },
  { icon: <MdInsights />, title: "Progress Insights", text: "Weak-topic detection, readiness tracking and recommended next steps on a single dashboard." },
];

const ROLES = [
  {
    key: "student",
    label: "Students",
    icon: <MdSchool />,
    title: "Everything you need to prepare, in one place",
    points: [
      "Enrol in free courses and learn from notes, videos and PDFs",
      "Practise with quizzes, mock tests and games",
      "See your weak topics and a clear next step every day",
      "Revise mistakes on a spaced schedule with the Mistake Garden",
      "Rehearse with the AI mock interview and polish your resume",
      "Ask doubts and learn from faculty and peer mentors",
    ],
  },
  {
    key: "faculty",
    label: "Faculty",
    icon: <MdCastForEducation />,
    title: "Teach, track and support your own classes",
    points: [
      "Upload notes, videos and quizzes to the courses you teach",
      "See only the students enrolled in your courses",
      "Spot students who need attention and send them a nudge",
      "Answer doubts for your subjects and nominate peer mentors",
      "Download class reports as CSV for your records",
      "Get notified only about what concerns your courses",
    ],
  },
  {
    key: "admin",
    label: "Administrators",
    icon: <MdAdminPanelSettings />,
    title: "Run the whole platform with full control",
    points: [
      "Create courses and assign them to faculty",
      "Approve faculty accounts and manage every user and role",
      "Manage game question banks and bulk-import content",
      "Monitor sign-ups, activity and platform health",
      "Receive alerts for faculty access requests and new students",
      "Review learner analytics across all courses",
    ],
  },
];

const STEPS = [
  { n: "01", title: "Create your account", text: "Sign up with your college email. Faculty accounts are verified by the administrator." },
  { n: "02", title: "Choose your courses", text: "Enrol in the subjects you are preparing and start with the recommended topics." },
  { n: "03", title: "Practise and revise", text: "Take quizzes and tests, then let the platform bring your mistakes back at the right time." },
  { n: "04", title: "Track and get placed", text: "Follow your readiness, fix weak areas and rehearse with mock interviews." },
];

const SUBJECTS = ["Data Structures & Algorithms", "Object-Oriented Programming", "Database Management", "Operating Systems", "Computer Networks", "Aptitude & Reasoning", "Web Development", "Interview Preparation"];

const FAQS = [
  { q: "Is PrepGenius AI free for students?", a: "Yes. All courses, notes, quizzes, mock tests and games are free. Content is published and managed by the administrator and faculty." },
  { q: "Who can create courses and upload content?", a: "Administrators create courses and assign them to faculty. Faculty can upload content only to the courses assigned to them." },
  { q: "How do faculty accounts work?", a: "Faculty can register on the sign-up page. The administrator is notified and must approve the account before the first login." },
  { q: "What happens to the questions I get wrong?", a: "They are saved as revision cards in the Mistake Garden and shown again after 1, 3, 7, 14 and 30 days until you answer them correctly." },
  { q: "How does the resume analyzer work?", a: "It scores keywords, sections, impact words, contact details and length, then compares your skills with a job description and lists the gaps to close." },
  { q: "Can I use it on my phone?", a: "Yes. The whole platform is responsive and works on phones, tablets and laptops." },
];

const Faq = ({ q, a }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className={`faqItem ${open ? "faqItem--open" : ""}`}>
      <button className="faqQ" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span>{q}</span>
        <MdExpandMore className="faqChevron" />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            className="faqA"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            <p>{a}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const Counter = ({ value }) => {
  const [n, setN] = useState(0);
  useEffect(() => {
    let raf;
    const t0 = performance.now();
    const run = (t) => {
      const p = Math.min((t - t0) / 1200, 1);
      setN(Math.round(value * (1 - (1 - p) ** 3)));
      if (p < 1) raf = requestAnimationFrame(run);
    };
    raf = requestAnimationFrame(run);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <>{n.toLocaleString()}</>;
};

const LandingPage = () => {
  const navigate = useNavigate();
  const [live, setLive] = useState(null);
  const [role, setRole] = useState("student");
  const [menu, setMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    getPublicStats().then((r) => setLive(r.data)).catch(() => setLive(null));
  }, []);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  const go = (id) => {
    setMenu(false);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  // only real figures, and only when they are large enough to be meaningful
  const facts = live
    ? [
        { v: live.courses, label: "Courses" },
        { v: live.contentItems, label: "Learning resources" },
        { v: live.gameQuestions, label: "Practice questions" },
        { v: live.students, label: "Registered learners" },
      ].filter((f) => f.v >= 10)
    : [];

  const current = ROLES.find((r) => r.key === role);

  return (
    <PageFade>
      <div className="lp">
        {/* NAV */}
        <header className={`lpNav ${scrolled ? "lpNav--scrolled" : ""}`}>
          <div className="lpNavIn">
            <button className="lpBrand" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} aria-label="PrepGenius AI home">
              <Logo size="sm" />
            </button>
            <nav className={`lpLinks ${menu ? "lpLinks--open" : ""}`}>
              <button onClick={() => go("features")}>Features</button>
              <button onClick={() => go("roles")}>For everyone</button>
              <button onClick={() => go("how")}>How it works</button>
              <button onClick={() => go("faq")}>FAQ</button>
              <button onClick={() => go("contact")}>Contact</button>
              <div className="lpLinksCta">
                <button className="btn btn--ghost" onClick={() => navigate("/login")}>Log in</button>
                <button className="btn btn--solid" onClick={() => navigate("/signup")}>Create account</button>
              </div>
            </nav>
            <div className="lpNavCta">
              <button className="btn btn--ghost" onClick={() => navigate("/login")}>Log in</button>
              <button className="btn btn--solid" onClick={() => navigate("/signup")}>Create account <MdArrowForward /></button>
            </div>
            <button className="lpBurger" onClick={() => setMenu(!menu)} aria-label="Toggle menu">
              {menu ? <MdClose /> : <MdMenu />}
            </button>
          </div>
        </header>

        {/* HERO */}
        <section className="lpHero">
          <div className="lpWrap lpHeroGrid">
            <div className="lpHeroText">
              <motion.span className="lpEyebrow" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
                Placement preparation platform for B.Tech students
              </motion.span>
              <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.6 }}>
                Prepare with structure.<br />Revise with intelligence.
              </motion.h1>
              <motion.p className="lpLead" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.32, duration: 0.6 }}>
                Courses from your own faculty, practice and mock tests, spaced revision of your mistakes, AI interview rehearsal and mentor-backed doubt support, together on one platform.
              </motion.p>
              <motion.div className="lpHeroBtns" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.44, duration: 0.6 }}>
                <button className="btn btn--solid btn--lg" onClick={() => navigate("/signup")}>Get started free <MdArrowForward /></button>
                <button className="btn btn--outline btn--lg" onClick={() => go("features")}>Explore the platform</button>
              </motion.div>
              <motion.ul className="lpTicks" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}>
                <li><MdCheckCircle /> Free for students</li>
                <li><MdCheckCircle /> Faculty-managed content</li>
                <li><MdCheckCircle /> Works on every device</li>
              </motion.ul>
            </div>
            <div className="lpHeroArt">
              <Hero3D />
              <span className="chip chip--1">Mock Interview</span>
              <span className="chip chip--2">Mistake Garden</span>
              <span className="chip chip--3">Study Plan</span>
              <span className="chip chip--4">Resume Analyzer</span>
            </div>
          </div>
        </section>

        {/* LIVE FACTS (only when real and meaningful) */}
        {facts.length >= 2 && (
          <section className="lpFacts">
            <div className="lpWrap lpFactsGrid">
              {facts.map((f) => (
                <Reveal key={f.label} className="lpFact">
                  <strong><Counter value={f.v} />+</strong>
                  <span>{f.label}</span>
                </Reveal>
              ))}
            </div>
          </section>
        )}

        {/* FEATURES */}
        <section className="lpSection" id="features">
          <div className="lpWrap">
            <Reveal className="lpHead">
              <span className="lpKicker">Platform</span>
              <h2>Everything a placement season asks for</h2>
              <p>Learning, practice, revision and guidance, designed to work together rather than as separate tools.</p>
            </Reveal>
            <div className="lpFeatGrid">
              {FEATURES.map((f, i) => (
                <Reveal key={f.title} delay={(i % 4) * 0.07}>
                  <TiltCard className="featCard">
                    <span className="featIcon">{f.icon}</span>
                    <h3>{f.title}</h3>
                    <p>{f.text}</p>
                  </TiltCard>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ROLES */}
        <section className="lpSection lpSection--tint" id="roles">
          <div className="lpWrap">
            <Reveal className="lpHead">
              <span className="lpKicker">One platform, three roles</span>
              <h2>Built for students, faculty and administrators</h2>
              <p>Each role gets its own console and sees only what it needs. Access is enforced on the server.</p>
            </Reveal>
            <div className="roleTabs" role="tablist">
              {ROLES.map((r) => (
                <button key={r.key} role="tab" aria-selected={role === r.key} className={`roleTab ${role === r.key ? "roleTab--on" : ""}`} onClick={() => setRole(r.key)}>
                  {r.icon} {r.label}
                </button>
              ))}
            </div>
            <AnimatePresence mode="wait">
              <motion.div
                key={current.key}
                className="rolePanel"
                initial={{ opacity: 0, rotateX: -12, y: 20 }}
                animate={{ opacity: 1, rotateX: 0, y: 0 }}
                exit={{ opacity: 0, rotateX: 12, y: -20 }}
                transition={{ duration: 0.35 }}
              >
                <h3>{current.title}</h3>
                <ul>
                  {current.points.map((p) => (<li key={p}><MdCheckCircle />{p}</li>))}
                </ul>
                <button className="btn btn--solid" onClick={() => navigate("/login")}>
                  Log in as {current.label.toLowerCase().replace("administrators", "admin")} <MdArrowForward />
                </button>
              </motion.div>
            </AnimatePresence>
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section className="lpSection" id="how">
          <div className="lpWrap">
            <Reveal className="lpHead">
              <span className="lpKicker">How it works</span>
              <h2>From sign-up to placement-ready in four steps</h2>
            </Reveal>
            <div className="stepGrid">
              {STEPS.map((s, i) => (
                <Reveal key={s.n} delay={i * 0.09}>
                  <div className="stepCard">
                    <span className="stepNum">{s.n}</span>
                    <h3>{s.title}</h3>
                    <p>{s.text}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* SUBJECTS */}
        <section className="lpSection lpSection--tint">
          <div className="lpWrap">
            <Reveal className="lpHead">
              <span className="lpKicker">Subjects</span>
              <h2>Core subjects covered for placements</h2>
            </Reveal>
            <Reveal className="subjectWrap">
              {SUBJECTS.map((s) => (<span key={s} className="subject">{s}</span>))}
            </Reveal>
          </div>
        </section>

        {/* FAQ */}
        <section className="lpSection" id="faq">
          <div className="lpWrap lpWrap--narrow">
            <Reveal className="lpHead">
              <span className="lpKicker">FAQ</span>
              <h2>Common questions</h2>
            </Reveal>
            <Reveal>{FAQS.map((f) => (<Faq key={f.q} {...f} />))}</Reveal>
          </div>
        </section>

        {/* CTA */}
        <section className="lpCta">
          <div className="lpWrap">
            <Reveal>
              <h2>Start preparing today</h2>
              <p>Create your account in a minute and get your first study plan.</p>
              <div className="lpHeroBtns lpHeroBtns--center">
                <button className="btn btn--light btn--lg" onClick={() => navigate("/signup")}>Create free account <MdArrowForward /></button>
                <button className="btn btn--line btn--lg" onClick={() => navigate("/login")}>Log in</button>
              </div>
            </Reveal>
          </div>
        </section>

        {/* FOOTER */}
        <footer className="lpFooter" id="contact">
          <div className="lpWrap lpFooterGrid">
            <div>
              <Logo size="sm" />
              <p className="lpFootText">A placement preparation and learning analytics platform for engineering students.</p>
            </div>
            <div>
              <h4>Platform</h4>
              <ul>
                <li><button onClick={() => go("features")}>Features</button></li>
                <li><button onClick={() => go("roles")}>Roles</button></li>
                <li><button onClick={() => go("how")}>How it works</button></li>
                <li><button onClick={() => go("faq")}>FAQ</button></li>
              </ul>
            </div>
            <div>
              <h4>Account</h4>
              <ul>
                <li><button onClick={() => navigate("/login")}>Log in</button></li>
                <li><button onClick={() => navigate("/signup")}>Create account</button></li>
                <li><button onClick={() => navigate("/forgot-password")}>Forgot password</button></li>
              </ul>
            </div>
            <div>
              <h4>Contact</h4>
              <ul className="lpFootPlain">
                <li>Department of Computing &amp; Informatics</li>
                <li>School of Engineering &amp; Sciences</li>
                <li>Sir Padampat Singhania University, Udaipur</li>
              </ul>
            </div>
          </div>
          <div className="lpFootBar">© 2026 PrepGenius AI. All rights reserved.</div>
        </footer>
      </div>
    </PageFade>
  );
};

export default LandingPage;
