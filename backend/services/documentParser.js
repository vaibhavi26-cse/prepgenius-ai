// Turns the text of an uploaded document into ready-to-save content items.
const TYPES = ["mcq", "quiz", "mockTest", "note", "resource", "video", "interviewQuestion"];
const ALIASES = {
  mcqs: "mcq",
  quizzes: "quiz",
  mock: "mockTest",
  notes: "note",
  resources: "resource",
  links: "resource",
  videos: "video",
  interview: "interviewQuestion",
  "interview question": "interviewQuestion",
  "interview questions": "interviewQuestion",
};

const URL_RE = /(https?:\/\/[^\s)>\]]+)/i;
const META_RE = /^@(\w+)\s*:\s*(.*)$/;
const isSeparator = (l) => /^\s*(-{3,}|={3,}|_{3,})\s*$/.test(l);

const normType = (t = "") => {
  const k = String(t).trim().toLowerCase().replace(/[_-]/g, " ");
  const compact = k.replace(/\s+/g, "");
  return TYPES.find((x) => x.toLowerCase() === compact) || ALIASES[k] || null;
};

const normDifficulty = (d = "") =>
  ({ easy: "Easy", medium: "Medium", hard: "Hard" })[String(d).trim().toLowerCase()];

// ── split the document into sections (by "---" or by each new @type line) ──
const splitSections = (text) => {
  const sections = [];
  let cur = [];
  let seenType = false;
  const flush = () => {
    if (cur.join("").trim()) sections.push(cur.join("\n"));
    cur = [];
  };
  for (const line of text.split("\n")) {
    if (isSeparator(line)) {
      flush();
      seenType = false;
      continue;
    }
    const m = line.trim().match(META_RE);
    if (m && m[1].toLowerCase() === "type") {
      if (seenType) flush();
      seenType = true;
    }
    cur.push(line);
  }
  flush();
  return sections;
};

// ── guess the type when the professor didn't write @type ──
const detectType = (body) => {
  const lines = body.split("\n").map((l) => l.trim()).filter(Boolean);
  const hasOpts = lines.some((l) => /^\(?[A-Da-d][).:]\s+\S/.test(l));
  const hasAns = lines.some((l) => /^(?:correct\s+)?(?:answer|ans)\s*[:\-=]/i.test(l));
  if (hasOpts && hasAns) return "mcq";
  if (lines.length && lines.every((l) => URL_RE.test(l))) return "resource";
  if (lines.some((l) => /^Q\s*[:.]/i.test(l)) && lines.some((l) => /^A\s*:/i.test(l)))
    return "interviewQuestion";
  return "note";
};

// ── multiple-choice questions ──
const Q_NUM = /^(?:Q(?:uestion)?\s*\.?\s*)?(\d+)\s*[.):\-]\s*(.+)$/i;
const Q_PLAIN = /^Q(?:uestion)?\s*[:.)\-]\s*(.+)$/i;
const OPT = /^\(?([A-Ha-h])[).:]\s*(.+)$/;
const ANS = /^(?:correct\s+)?(?:answer|ans)\s*[:\-=]\s*(.+)$/i;
const EXPL = /^(?:explanation|exp|solution)\s*[:\-]/i;

const parseQuestions = (body, warnings, label) => {
  const raw = [];
  let cur = null;
  let inExpl = false;

  for (const l of body.split("\n")) {
    const line = l.trim();
    if (!line) continue;

    let m = line.match(Q_NUM);
    let qtext = m ? m[2] : null;
    if (!m) {
      m = line.match(Q_PLAIN);
      qtext = m ? m[1] : null;
    }
    if (m) {
      cur = { text: qtext, options: [], answer: null };
      raw.push(cur);
      inExpl = false;
      continue;
    }
    if (EXPL.test(line)) {
      inExpl = true;
      continue;
    }
    if (!cur || inExpl) continue;

    if ((m = line.match(ANS))) {
      cur.answer = m[1].trim();
    } else if ((m = line.match(OPT))) {
      cur.options.push(m[2].trim());
    } else if (cur.options.length) {
      cur.options[cur.options.length - 1] += " " + line;
    } else {
      cur.text += " " + line;
    }
  }

  const questions = [];
  raw.forEach((q, i) => {
    if (q.options.length < 2) {
      warnings.push(`${label} Q${i + 1}: needs at least 2 options, skipped.`);
      return;
    }
    const a = (q.answer || "").trim();
    let idx = -1;
    const letter = a.match(/^\(?([A-Ha-h])\)?(?:[\s.):,-]|$)/);
    if (letter) idx = letter[1].toUpperCase().charCodeAt(0) - 65;
    else if (/^\d+$/.test(a)) idx = parseInt(a, 10) - 1;
    else idx = q.options.findIndex((o) => o.toLowerCase() === a.toLowerCase());

    if (idx < 0 || idx >= q.options.length) {
      warnings.push(`${label} Q${i + 1}: correct answer missing or invalid ("${a}"), skipped.`);
      return;
    }
    questions.push({
      questionText: q.text.trim(),
      options: q.options,
      correctAnswerIndex: idx,
    });
  });
  return questions;
};

// ── one section -> one or more content items ──
const parseSection = (raw, idx, warnings) => {
  const label = `Section ${idx + 1}`;
  const meta = {};
  const bodyLines = [];
  for (const line of raw.split("\n")) {
    const m = line.trim().match(META_RE);
    if (m) meta[m[1].toLowerCase()] = m[2].trim();
    else bodyLines.push(line);
  }
  const body = bodyLines.join("\n").trim();
  if (!body) {
    warnings.push(`${label}: no content found, skipped.`);
    return [];
  }

  let type = normType(meta.type);
  if (meta.type && !type) {
    warnings.push(`${label}: unknown type "${meta.type}", auto-detecting instead.`);
  }
  if (!type) type = detectType(body);

  // MCQ / quiz / mock test
  if (["mcq", "quiz", "mockTest"].includes(type)) {
    const qs = parseQuestions(body, warnings, label);
    if (!qs.length) {
      warnings.push(`${label}: no valid questions found.`);
      return [];
    }
    const nice = type === "mockTest" ? "Mock Test" : type === "quiz" ? "Quiz" : "MCQ Set";
    const item = {
      type,
      title: meta.title || `${meta.module || "Imported"} — ${nice}`,
      module: meta.module || "",
      questionBank: qs,
    };
    const diff = normDifficulty(meta.difficulty);
    if (diff) item.difficulty = diff;
    if (meta.time) item.time = meta.time;
    if (type === "mockTest") {
      item.duration = Number(meta.duration) || Math.max(10, qs.length);
      if (meta.positive) item.positiveMarks = Number(meta.positive);
      if (meta.negative) item.negativeMarks = Number(meta.negative);
    }
    return [item];
  }

  // notes
  if (type === "note") {
    const blocks = body.split(/^(?=#\s+\S)/m).map((b) => b.trim()).filter(Boolean);
    return blocks.map((b) => {
      const hm = b.match(/^#\s+(.+)\n?/);
      const title =
        meta.title && blocks.length === 1
          ? meta.title
          : hm
            ? hm[1].trim()
            : b.split("\n")[0].slice(0, 80);
      const text = hm ? b.replace(/^#\s+.+\n?/, "").trim() : b;
      return {
        type: "note",
        title,
        module: meta.module || "",
        subtopic: meta.subtopic || "",
        body: text || b,
      };
    });
  }

  // resources (links to other platforms)
  if (type === "resource" || type === "video") {
    const items = [];
    body.split("\n").forEach((l) => {
      const line = l.trim();
      if (!line) return;
      const m = line.match(URL_RE);
      if (!m) {
        warnings.push(`${label}: skipped a line with no link: "${line.slice(0, 50)}"`);
        return;
      }
      const url = m[1].replace(/[.,;]+$/, "");
      let host = "";
      try {
        host = new URL(url).hostname.replace(/^www\./, "");
      } catch {
        /* ignore */
      }
      let title = line
        .replace(m[1], "")
        .replace(/^[\s|\-–:•*]+|[\s|\-–:•*]+$/g, "")
        .trim();
      if (!title) title = host || url;
      items.push({ type, title, url, source: type === "video" && /youtu/.test(host) ? "YouTube" : host, module: meta.module || "" });
    });
    return items;
  }

  // interview questions (Q: ... / A: ...)
  if (type === "interviewQuestion") {
    const pairs = [];
    let cur = null;
    let mode = null;
    for (const l of body.split("\n")) {
      const line = l.trim();
      if (!line) continue;
      let m = line.match(/^Q(?:uestion)?\s*\d*\s*[:.)]\s*(.+)$/i);
      if (m) {
        cur = { question: m[1], answer: "" };
        pairs.push(cur);
        mode = "q";
        continue;
      }
      m = line.match(/^A(?:nswer|ns)?\s*[:.)]\s*(.*)$/i);
      if (m && cur) {
        cur.answer = m[1];
        mode = "a";
        continue;
      }
      if (cur) {
        if (mode === "a") cur.answer += (cur.answer ? "\n" : "") + line;
        else cur.question += " " + line;
      }
    }
    return pairs
      .filter((p) => {
        if (!p.answer.trim()) {
          warnings.push(`${label}: question without an answer skipped: "${p.question.slice(0, 40)}"`);
          return false;
        }
        return true;
      })
      .map((p) => ({
        type: "interviewQuestion",
        question: p.question.trim(),
        answer: p.answer.trim(),
        module: meta.module || "",
        subtopic: meta.subtopic || "",
      }));
  }

  return [];
};

export const parseDocument = (text) => {
  const warnings = [];
  const clean = String(text)
    .replace(/\r\n?/g, "\n")
    .replace(/\u00a0/g, " ")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"');
  const sections = splitSections(clean);
  const items = sections.flatMap((s, i) => parseSection(s, i, warnings));
  return { items, warnings };
};

export { TYPES };