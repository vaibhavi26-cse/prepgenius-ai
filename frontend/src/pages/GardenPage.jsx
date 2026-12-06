import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import MainLayout from "../layouts/MainLayout";
import {
  getGarden,
  getGardenPractice,
  waterPlant,
  getPlantHelp,
  getFlashcards,
  reviewPlant,
} from "../services/api";

const STAGES = ["L0", "L1", "L2", "L3", "L4", "L5"];
const STAGE_NAMES = ["New", "Learning", "Reviewing", "Familiar", "Strong", "Mastered"];

// key sentences from the recommended notes, de-duplicated
const pointsFrom = (help) =>
  help
    ? [...new Set(help.resources.flatMap((r) => r.snippets || []))].slice(0, 4)
    : [];

// remove markdown symbols such as **bold** that the notes may contain
const plain = (t = "") => String(t).replace(/\*\*/g, "").replace(/[`#>]/g, "").replace(/\s+/g, " ").trim();

export default function GardenPage() {
  const navigate = useNavigate();
  const [plants, setPlants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [practice, setPractice] = useState(null);
  const [flash, setFlash] = useState(null); // { cards, i, help, known, done }
  const [detail, setDetail] = useState(null);
  const [msg, setMsg] = useState("");

  const load = async () => {
    try {
      const res = await getGarden();
      setPlants(res.data.plants || []);
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };
  useEffect(() => {
    load();
  }, []);

  // load the "remember these points" for the card currently shown
  useEffect(() => {
    if (!flash || flash.done) return;
    const c = flash.cards[flash.i];
    if (!c || flash.help[c._id]) return;
    getPlantHelp(c._id)
      .then((res) =>
        setFlash((f) => (f ? { ...f, help: { ...f.help, [c._id]: res.data } } : f)),
      )
      .catch(() => {});
  }, [flash?.i, flash?.cards]);

  const dueCount = plants.filter((p) => p.due).length;
  const grown = plants.filter((p) => p.box >= 4).length;

  const groups = {};
  plants.forEach((p) => {
    const key = `${(p.subject || "").toUpperCase()} · ${p.module || "General"}`;
    (groups[key] = groups[key] || []).push(p);
  });

  const goStudy = (subject, r) =>
    navigate("/learning", { state: { openCourse: subject, contentId: r.id, type: r.type } });

  // ── plant study panel ──
  const openPlant = async (p) => {
    setDetail({ plant: p, loading: true });
    try {
      const res = await getPlantHelp(p._id);
      setDetail({ plant: p, loading: false, data: res.data });
    } catch (e) {
      setDetail({ plant: p, loading: false, error: true });
    }
  };

  // ── revision cards ──
  const startFlash = async () => {
    setMsg("");
    try {
      const res = await getFlashcards();
      if (!res.data.cards.length) {
        setMsg("No flashcards yet. They are created from the questions you answer incorrectly.");
        return;
      }
      setFlash({ cards: res.data.cards, i: 0, help: {}, known: 0, done: false });
    } catch (e) {
      setMsg("Could not load flashcards.");
    }
  };

  const rate = async (knew) => {
    const c = flash.cards[flash.i];
    try {
      await reviewPlant(c._id, knew);
    } catch (e) {
      console.error(e);
    }
    setFlash((f) => {
      const known = f.known + (knew ? 1 : 0);
      return f.i + 1 >= f.cards.length ? { ...f, known, done: true } : { ...f, known, i: f.i + 1 };
    });
  };

  const closeFlash = () => {
    setFlash(null);
    load();
  };

  // ── water practice ──
  const startPractice = async () => {
    setMsg("");
    try {
      const res = await getGardenPractice();
      if (!res.data.cards.length) {
        setMsg("Nothing is due for review right now. Check back later.");
        return;
      }
      setPractice({ cards: res.data.cards, i: 0, feedback: null, right: 0, done: false });
    } catch (e) {
      setMsg("Could not start the quiz. Please try again.");
    }
  };

  const answer = async (idx) => {
    if (practice.feedback) return;
    const card = practice.cards[practice.i];
    try {
      const res = await waterPlant(card._id, idx);
      setPractice((p) => ({
        ...p,
        feedback: { picked: idx, ...res.data },
        right: p.right + (res.data.correct ? 1 : 0),
      }));
    } catch (e) {
      console.error(e);
    }
  };

  const next = () => {
    setPractice((p) =>
      p.i + 1 >= p.cards.length ? { ...p, done: true } : { ...p, i: p.i + 1, feedback: null },
    );
  };

  const closePractice = () => {
    setPractice(null);
    load();
  };

  // ───────── Revision cards screen ─────────
  if (flash) {
    if (flash.done) {
      return (
        <MainLayout>
          <div className="gdPage">
            <div className="gdPractice gdDone">
              <div className="gdBig">✓</div>
              <h2>Review complete</h2>
              <p>
                You know <b>{flash.known}</b> of {flash.cards.length} cards. The remaining cards
                will be scheduled again soon. You will be reminded when more reviews are due.
              </p>
              <button className="gdBtn" onClick={closeFlash}>
                Back to Mistake Garden
              </button>
            </div>
          </div>
        </MainLayout>
      );
    }

    const c = flash.cards[flash.i];
    const h = flash.help[c._id];
    const points = pointsFrom(h);

    return (
      <MainLayout>
        <div className="gdPage">
          <div className="gdPractice gdRev">
            <div className="gdBar">
              <div className="gdBarFill" style={{ width: `${(flash.i / flash.cards.length) * 100}%` }} />
            </div>
            <p className="gdMeta">
              Card {flash.i + 1} of {flash.cards.length} ·{" "}
              <span className="gdChip">{c.subject?.toUpperCase()} · {c.module}</span>{" "}
              <span className="gdChip">{STAGES[c.box]} {STAGE_NAMES[c.box]}</span>
            </p>

            <h3 className="gdQ">{c.front}</h3>

            <div className="gdAnswerBox">
              <span>ANSWER</span>
              <p>{c.back}</p>
            </div>

            <h5 className="gdPointsTitle">Key points to remember</h5>
            {!h && <p className="gdMsg">Finding key points from your notes…</p>}
            {h && points.length > 0 && (
              <ul className="gdPoints">
                {points.map(plain).filter((p) => p.length > 25).map((p, i) => (
                  <li key={i}>{p}</li>
                ))}
              </ul>
            )}
            {h && points.length === 0 && (
              <ul className="gdPoints gdPoints--opts">
                {h.options.map((o, i) => (
                  <li key={i} className={i === h.correctAnswerIndex ? "gdPt--right" : "gdPt--wrong"}>
                    {i === h.correctAnswerIndex ? "✔" : "✗"} {o}
                  </li>
                ))}
              </ul>
            )}

            {h && h.resources.length > 0 && (
              <div className="gdMore">
                <span>Study more:</span>
                {h.resources.slice(0, 2).map((r) => (
                  <button key={r.id} className="gdChip gdChip--btn" onClick={() => goStudy(h.subject, r)}>
                    {r.type === "video" ? "Video" : "Notes"} · {r.title}
                  </button>
                ))}
              </div>
            )}

            <div className="gdRate">
              <button className="gdBtn gdBtn--ghost" onClick={() => rate(false)}>
                Needs more practice
                <small>shown again tomorrow</small>
              </button>
              <button className="gdBtn" onClick={() => rate(true)}>
                I know this
                <small>scheduled for later</small>
              </button>
            </div>
            <button className="gdLink" onClick={closeFlash}>
              Back to Mistake Garden
            </button>
          </div>
        </div>
      </MainLayout>
    );
  }

  // ───────── Practice screen ─────────
  if (practice) {
    const card = practice.cards[practice.i];
    return (
      <MainLayout>
        <div className="gdPage">
          <div className="gdPractice">
            {practice.done ? (
              <div className="gdDone">
                <div className="gdBig">✓</div>
                <h2>Quiz complete</h2>
                <p>
                  You answered {practice.right} of {practice.cards.length} correctly. Correct answers move a
                  question to a higher level; incorrect ones return it to Level 1.
                </p>
                <button className="gdBtn" onClick={closePractice}>
                  Back to Mistake Garden
                </button>
              </div>
            ) : (
              <>
                <p className="gdMeta">
                  Question {practice.i + 1} of {practice.cards.length} ·{" "}
                  {card.subject?.toUpperCase()} · {card.module}
                </p>
                <h3 className="gdQ">{card.questionText}</h3>
                <div className="gdOptions">
                  {card.options.map((opt, i) => {
                    const f = practice.feedback;
                    let cls = "gdOpt";
                    if (f && i === f.correctAnswerIndex) cls += " gdOpt--right";
                    else if (f && i === f.picked) cls += " gdOpt--wrong";
                    return (
                      <button key={i} className={cls} onClick={() => answer(i)}>
                        <b>{String.fromCharCode(65 + i)}</b> {opt}
                      </button>
                    );
                  })}
                </div>
                {practice.feedback && (
                  <div className="gdFeedback">
                    <span className="gdBig">{practice.feedback.correct ? "✓" : "✗"}</span>
                    <span>
                      {practice.feedback.correct
                        ? `Correct. This question moved to: ${STAGE_NAMES[practice.feedback.box]}`
                        : "Incorrect. This question returns to Level 1 and will be reviewed again soon."}
                    </span>
                    <button className="gdBtn" onClick={next}>
                      {practice.i + 1 >= practice.cards.length ? "Finish" : "Next"}
                    </button>
                  </div>
                )}
                <button className="gdLink" onClick={closePractice}>
                  Exit
                </button>
              </>
            )}
          </div>
        </div>
      </MainLayout>
    );
  }

  // ───────── Mistake Garden screen ─────────
  return (
    <MainLayout>
      <div className="gdPage">
        <h1 className="gdTitle">Mistake Garden</h1>
        <p className="gdSub">
          Questions you answer incorrectly are saved here and scheduled for review at increasing
          intervals (1, 3, 7, 14 and 30 days) until you master them. Select a question to study it.
        </p>

        {dueCount > 0 && (
          <div className="gdReminder">
            <span>
              <b>{dueCount}</b> {dueCount === 1 ? "question is" : "questions are"} due for review today.
            </span>
            <button className="gdBtn gdBtn--sm" onClick={startFlash}>
              Start review
            </button>
          </div>
        )}

        <div className="gdStats">
          <div className="gdStat"><b>{plants.length}</b><span>Saved questions</span></div>
          <div className="gdStat"><b>{dueCount}</b><span>Due for review</span></div>
          <div className="gdStat"><b>{grown}</b><span>Mastered</span></div>
          <button className="gdBtn" onClick={startFlash} disabled={!plants.length}>
            Flashcards
          </button>
          <button className="gdBtn gdBtn--ghost" onClick={startPractice} disabled={!plants.length}>
            Quick quiz
          </button>
        </div>
        {msg && <p className="gdMsg">{msg}</p>}
        {loading && <p className="gdMsg">Loading…</p>}

        {!loading && plants.length === 0 && (
          <div className="gdEmpty">
            <p>Nothing to review yet. Take a quiz or a mock test; the questions you miss will appear here.</p>
          </div>
        )}

        {Object.entries(groups).map(([name, list]) => (
          <div key={name} className="gdPlot">
            <h4 className="gdPlotName">{name}</h4>
            <div className="gdTiles">
              {list.map((p) => (
                <button
                  key={p._id}
                  className={`gdTile gdTile--l${p.box} ${p.due ? "gdTile--due" : ""}`}
                  onClick={() => openPlant(p)}
                >
                  <span className="gdTileQ">{p.questionText}</span>
                  <span className="gdTileMeta">
                    <span className="gdLevel">{STAGE_NAMES[p.box]}</span>
                    {p.due && <span className="gdDue">Due</span>}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* ── Study panel ── */}
      {detail &&
        createPortal(
          <div className="gdModalBack" onClick={() => setDetail(null)}>
            <div className="gdModal" onClick={(e) => e.stopPropagation()}>
              <button className="gdModalClose" onClick={() => setDetail(null)}>✕</button>

              {detail.loading && <p className="gdMsg">Finding the best study material for you…</p>}
              {detail.error && <p className="gdMsg">Could not load this question. Please try again.</p>}

              {detail.data && (
                <>
                  <p className="gdMeta">
                    {detail.data.subject?.toUpperCase()} · {detail.data.module} ·{" "}
                    {STAGE_NAMES[detail.plant.box]}
                  </p>
                  <h3 className="gdQ">{plain(detail.data.question)}</h3>

                  <div className="gdSection">
                    <h5>Correct answer</h5>
                    <p className="gdAnswer">{plain(detail.data.answer)}</p>
                  </div>

                  {pointsFrom(detail.data).map(plain).filter((t) => t.length > 25).length > 0 && (
                    <div className="gdSection">
                      <h5>Remember these points</h5>
                      <ul className="gdPoints">
                        {pointsFrom(detail.data).map(plain).filter((t) => t.length > 25).map((t, i) => (
                          <li key={i}>{t}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="gdSection">
                    <h5>Topics to go through again</h5>
                    <p className="gdHelp">
                      Study these in order to understand the concept behind this question. After each one, come back and try the quiz again.
                    </p>
                    {detail.data.resources.length === 0 && (
                      <p className="gdMsg">No matching notes or videos found yet. Ask your faculty to add material for this topic.</p>
                    )}
                    {detail.data.resources.map((r, i) => (
                      <div key={r.id} className="gdStep">
                        <span className="gdStepNo">{i + 1}</span>
                        <div className="gdResInfo">
                          <b>{r.title}</b>
                          <span>
                            <i className={`gdKind gdKind--${r.type === "video" ? "video" : "notes"}`}>{r.type === "video" ? "Video" : "Notes"}</i>
                            {i === 0 ? "Start here: best match for this question" : i === 1 ? "Read next" : "Also helpful"}
                          </span>
                        </div>
                        <button className="gdBtn gdBtn--sm" onClick={() => goStudy(detail.data.subject, r)}>
                          {r.type === "video" ? "Watch" : "Read"}
                        </button>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>,
          document.body,
        )}
    </MainLayout>
  );
}