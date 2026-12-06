import mammoth from "mammoth";
import { logActivity } from "../utils/logActivity.js";
import Content from "../models/Content.js";

const ML_URL = process.env.ML_URL || "http://127.0.0.1:8000";
const grade = (x) => (x >= 80 ? "Excellent" : x >= 60 ? "Good" : x >= 40 ? "Fair" : "Poor");

// ML service: skill-lexicon + TF-IDF match between resume and job description
async function matchWithML(resume, job) {
  try {
    const r = await fetch(`${ML_URL}/resume/match`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resume: resume.slice(0, 12000), job: job.slice(0, 6000) }),
      signal: AbortSignal.timeout(6000),
    });
    if (!r.ok) throw new Error(`ML replied ${r.status}`);
    return await r.json();
  } catch (err) {
    console.error("Resume ML unavailable:", err.message);
    return null;
  }
}

// connect missing skills to PrepGenius course content (recommender: TF-IDF + cosine)
async function learningLinks(missing) {
  if (!missing?.length) return [];
  try {
    const items = await Content.find({ type: { $in: ["note", "video", "pdf"] } })
      .select("title type subject body")
      .limit(300)
      .lean();
    if (!items.length) return [];
    const bySlug = {};
    items.forEach((i) => (bySlug[String(i._id)] = i));
    const r = await fetch(`${ML_URL}/recommend`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        query: missing.join(" "),
        documents: items.map((i) => ({ id: String(i._id), type: i.type, title: i.title || "", text: (i.body || "").slice(0, 1200) })),
        top_k: 4,
      }),
      signal: AbortSignal.timeout(6000),
    });
    if (!r.ok) return [];
    const data = await r.json();
    return data.results
      .filter((x) => x.score > 0.05)
      .map((x) => ({ id: x.id, title: x.title, type: x.type, subject: bySlug[x.id]?.subject }));
  } catch {
    return [];
  }
}

// explainable score: every part is a measurable fact about the resume
function computeBreakdown({ ml, sectionsFound, quantifiedLines, wordCount, emailFound, phoneFound }) {
  const keywords = ml ? ml.coverage : 40;
  const sections = Math.min(100, (sectionsFound.length / SECTION_KEYWORDS.length) * 100);
  const impact = Math.min(100, quantifiedLines * 25);
  const contact = (emailFound ? 50 : 0) + (phoneFound ? 50 : 0);
  const length = wordCount < 150 ? 30 : wordCount < 300 ? 70 : wordCount <= 900 ? 100 : wordCount <= 1200 ? 70 : 50;
  const score = Math.round(keywords * 0.4 + sections * 0.2 + impact * 0.2 + contact * 0.1 + length * 0.1);
  return {
    score,
    parts: {
      keywordMatch: Math.round(keywords),
      sections: Math.round(sections),
      impact: Math.round(impact),
      contact: Math.round(contact),
      length: Math.round(length),
    },
  };
}

function ruleSuggestions({ ml, sectionsFound, quantifiedLines, wordCount, emailFound, phoneFound }) {
  const out = [];
  const lacking = SECTION_KEYWORDS.filter((k) => !sectionsFound.includes(k));
  if (ml?.missing?.length) out.push(`Add the missing skills the job asks for, if you have them: ${ml.missing.slice(0, 4).join(", ")}.`);
  if (quantifiedLines < 2) out.push("Add numbers to your achievements, e.g. 'reduced load time by 30%'.");
  if (lacking.length) out.push(`Add clear section headings for: ${lacking.slice(0, 3).join(", ")}.`);
  if (!emailFound || !phoneFound) out.push("Include both an email address and a phone number at the top.");
  if (wordCount < 250) out.push("Your resume is short. Describe your projects in more detail.");
  if (wordCount > 900) out.push("Your resume is long. Trim it to one page for fresher roles.");
  return out.slice(0, 5);
}

const SECTION_KEYWORDS = [
  "experience",
  "education",
  "projects",
  "skills",
  "certifications",
];

// crude but useful signal: lines with a number + a metric-ish word nearby
const QUANT_PATTERN = /(\d+(\.\d+)?%|\$\d+|\b\d{2,}\b)/;
const METRIC_CONTEXT =
  /(increased|reduced|improved|optimized|decreased|grew|saved|boosted|cut|scaled|accelerated)/i;

function extractSections(text) {
  const lower = text.toLowerCase();
  return SECTION_KEYWORDS.filter((kw) => lower.includes(kw));
}

function countQuantifiedLines(text) {
  return text
    .split("\n")
    .filter((line) => QUANT_PATTERN.test(line) && METRIC_CONTEXT.test(line))
    .length;
}

function hasContactInfo(text) {
  const emailFound = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(
    text,
  );
  const phoneFound = /(\+?\d{1,3}[-.\s]?)?\d{10}/.test(text);
  return { emailFound, phoneFound };
}

async function extractText(file) {
  if (file.mimetype === "application/pdf") {
    const { PDFParse } = await import("pdf-parse");
    const parser = new PDFParse({ data: file.buffer });
    const result = await parser.getText();
    await parser.destroy();
    return result.text;
  }
  // docx
  const result = await mammoth.extractRawText({ buffer: file.buffer });
  return result.value;
}
const MODELS = ["gemini-3.5-flash-lite", "gemini-3.5-flash"];
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function callGemini(prompt, maxTokens = 4000) {
  const MAX_ATTEMPTS = 2;

  for (const model of MODELS) {
    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      const geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.4,
              maxOutputTokens: maxTokens,
              responseMimeType: "application/json",
            },
          }),
        },
      );
      const data = await geminiRes.json();

      if (geminiRes.ok) {
        return (
          data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join("") ||
          ""
        );
      }

      console.error(`Gemini API error (${model}, attempt ${attempt}):`, data);

      const isBusy = [500, 503, 504].includes(geminiRes.status);
      if (!isBusy) {
        throw new Error(data?.error?.message || "AI request failed.");
      }

      if (attempt < MAX_ATTEMPTS) {
        await sleep(attempt * 1500);
      }
    }
  }

  throw new Error("AI is busy right now. Please try again in a moment.");
}

export const analyzeResume = async (req, res) => {
  try {
    if (!req.file) {
      return res
        .status(400)
        .json({ success: false, message: "No resume file uploaded." });
    }

    const jobDescription = (req.body.jobDescription || "").trim();
    if (!jobDescription) {
      return res
        .status(400)
        .json({ success: false, message: "Job description is required." });
    }

    const resumeText = await extractText(req.file);

    if (!resumeText || resumeText.trim().length < 50) {
      return res.status(422).json({
        success: false,
        message:
          "Couldn't extract readable text from this file. Try a text-based PDF (not a scanned image).",
      });
    }

    // Deterministic signals — these ground the AI's scoring instead of letting it guess blind
    const sectionsFound = extractSections(resumeText);
    const quantifiedLines = countQuantifiedLines(resumeText);
    const wordCount = resumeText.trim().split(/\s+/).length;
    const { emailFound, phoneFound } = hasContactInfo(resumeText);

    const ml = await matchWithML(resumeText, jobDescription);
    const mlLine = ml
      ? `- Skills the job needs that the resume HAS: ${ml.matched.join(", ") || "none"}\n- Skills the job needs that the resume LACKS: ${ml.missing.join(", ") || "none"}\n`
      : "";

    const factsSummary = `
Computed facts about this resume (use these, don't re-derive from scratch):
- Word count: ${wordCount}
- Sections detected: ${sectionsFound.length ? sectionsFound.join(", ") : "none clearly detected"}
- Lines with quantifiable achievements (numbers + impact words): ${quantifiedLines}
- Email present: ${emailFound}
- Phone number present: ${phoneFound}
${mlLine}`;

    const prompt = `
You are an ATS (Applicant Tracking System) resume analyzer for a student placement-prep platform.

RESUME TEXT:
"""
${resumeText.slice(0, 6000)}
"""

TARGET JOB DESCRIPTION:
"""
${jobDescription.slice(0, 3000)}
"""

${factsSummary}

Analyze how well this resume matches the job description and general ATS/resume best practices.
Respond with ONLY valid JSON, no markdown fences, no commentary, in exactly this shape:

{
  "atsScore": <integer 0-100>,
  "skills": "<one of: Excellent, Good, Fair, Poor>",
  "format": "<one of: Excellent, Good, Fair, Poor>",
  "keywords": "<one of: Match, Fair, Poor>",
 "suggestions": ["<3-5 specific, actionable suggestions, each under 25 words>"],
  "keywordGaps": ["<important keywords/skills from the job description missing in the resume, max 8>"]
}

Base "keywords" and "keywordGaps" on comparing the resume against the specific job description above — not generic keywords.
Be honest and specific — reference actual content from the resume in suggestions where possible.
`.trim();

    

    const facts = { ml, sectionsFound, quantifiedLines, wordCount, emailFound, phoneFound };
    const breakdown = computeBreakdown(facts);

    // Gemini adds qualitative feedback. If it fails, the ML + rule-based result still works.
    let ai = null;
    try {
      const rawText = await callGemini(prompt);
      ai = JSON.parse(rawText.replace(/```json|```/g, "").trim());
    } catch (aiErr) {
      console.error("Resume AI step failed, using ML-only result:", aiErr.message);
    }

    if (!ai && !ml) {
      return res.status(502).json({ success: false, message: "Analysis services are unavailable right now. Try again in a moment." });
    }

    const finalScore = ai && Number.isFinite(ai.atsScore) ? Math.round((ai.atsScore + breakdown.score) / 2) : breakdown.score;
    const kwCoverage = ml ? ml.coverage : breakdown.parts.keywordMatch;

    const parsed = {
      atsScore: Math.max(0, Math.min(100, finalScore)),
      skills: ai?.skills || grade(Math.round((breakdown.parts.keywordMatch + breakdown.parts.impact) / 2)),
      format: ai?.format || grade(Math.round((breakdown.parts.sections + breakdown.parts.contact + breakdown.parts.length) / 3)),
      keywords: ai?.keywords || (kwCoverage >= 70 ? "Match" : kwCoverage >= 40 ? "Fair" : "Poor"),
      suggestions: ai?.suggestions?.length ? ai.suggestions : ruleSuggestions(facts),
      keywordGaps: ml?.missing?.length ? ml.missing : ai?.keywordGaps || [],
      scoreSource: ai ? "AI + ML" : "ML only",
      breakdown: breakdown.parts,
      match: ml
        ? {
            coverage: ml.coverage,
            similarity: ml.similarity,
            matched: ml.matched,
            missing: ml.missing,
            extra: ml.extra_skills,
            method: ml.method,
          }
        : null,
      learn: await learningLinks(ml?.missing),
    };
    await logActivity(req.user._id);
    res.status(200).json({ success: true, result: parsed });
  } catch (error) {
    console.error("analyzeResume error:", error);
    const isQuotaError =
      error.message?.includes("quota") ||
      error.message?.includes("RESOURCE_EXHAUSTED");
    if (isQuotaError) {
      return res.status(429).json({
        success: false,
        quotaExceeded: true,
        message:
          "Daily AI usage limit reached. Please try again later or tomorrow.",
      });
    }
    res
      .status(500)
      .json({ success: false, message: "Failed to analyze resume." });
  }
};
