import mammoth from "mammoth";
import Content from "../models/Content.js";
import Course from "../models/Course.js";
import { parseDocument } from "../services/documentParser.js";

const QUESTION_TYPES = ["mcq", "quiz", "mockTest"];
const ALLOWED = [...QUESTION_TYPES, "note", "resource", "video", "interviewQuestion"];

const extractText = async (file) => {
  const name = (file.originalname || "").toLowerCase();
  if (name.endsWith(".docx"))
    return (
      await mammoth.extractRawText({ buffer: file.buffer })
    ).value.replace(/\n\n/g, "\n");
  if (name.endsWith(".pdf")) {
    const { PDFParse } = await import("pdf-parse");
    const parser = new PDFParse({ data: new Uint8Array(file.buffer) });
    try {
      const result = await parser.getText();
      return result.text;
    } finally {
      await parser.destroy?.();
    }
  }
  if (name.endsWith(".txt") || name.endsWith(".md"))
    return file.buffer.toString("utf8");
  throw new Error(
    "Unsupported file type. Upload a .docx, .pdf, .txt or .md file.",
  );
};

// POST /api/admin/import/parse (multipart "file") -> preview only, nothing saved
export const parseUpload = async (req, res) => {
  try {
    if (!req.file)
      return res
        .status(400)
        .json({ success: false, message: "No file uploaded." });
    const text = await extractText(req.file);
    if (!text.trim()) {
      return res.status(400).json({
        success: false,
        message:
          "The document looks empty. Scanned PDFs can't be read; use Word or text.",
      });
    }
    const { items, warnings } = parseDocument(text);
    res.json({
      success: true,
      fileName: req.file.originalname,
      items,
      warnings,
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// POST /api/admin/import/parse-text { text } -> same, for pasted text
export const parseText = async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) {
      return res
        .status(400)
        .json({ success: false, message: "No text provided." });
    }
    const { items, warnings } = parseDocument(text);
    res.json({ success: true, items, warnings });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// POST /api/admin/import/commit { subject, items } -> saves the reviewed items
export const commitImport = async (req, res) => {
  try {
    const { subject, items } = req.body;
    if (!subject || !Array.isArray(items) || !items.length) {
      return res
        .status(400)
        .json({ success: false, message: "Choose a course and add items." });
    }
    const course = await Course.findOne({
      slug: String(subject).toLowerCase(),
    });
    if (!course)
      return res
        .status(404)
        .json({ success: false, message: "Course not found." });

    const docs = [];
    const errors = [];

    items.forEach((it, i) => {
      const name = it.title || it.question || `item ${i + 1}`;
      if (!ALLOWED.includes(it.type)) {
        errors.push(`"${name}": unknown type.`);
        return;
      }
      const base = {
        subject: course.slug,
        type: it.type,
        module: it.module || undefined,
      };

      if (QUESTION_TYPES.includes(it.type)) {
        const bank = (it.questionBank || []).filter(
          (q) =>
            q.questionText &&
            Array.isArray(q.options) &&
            q.options.length >= 2 &&
            Number.isInteger(q.correctAnswerIndex) &&
            q.correctAnswerIndex >= 0 &&
            q.correctAnswerIndex < q.options.length,
        );
        if (!bank.length) return errors.push(`"${name}": no valid questions.`);
        docs.push({
          ...base,
          title: it.title || "Untitled",
          difficulty: it.difficulty || undefined,
          time: it.time || undefined,
          duration: it.type === "mockTest" ? it.duration : undefined,
          positiveMarks: it.positiveMarks,
          negativeMarks: it.negativeMarks,
          questionBank: bank,
        });
      } else if (it.type === "note") {
        if (!it.title) return errors.push(`A note has no title.`);
        docs.push({
          ...base,
          title: it.title,
          body: it.body || "",
          subtopic: it.subtopic || undefined,
        });
      } else if (it.type === "resource" || it.type === "video") {
        if (!it.url) return errors.push(`"${name}": no link.`);
        docs.push({
          ...base,
          title: it.title || it.url,
          url: it.url,
          source: it.source || undefined,
        });
      } else if (it.type === "interviewQuestion") {
        if (!it.question || !it.answer)
          return errors.push(`"${name}": needs a question and an answer.`);
        docs.push({
          ...base,
          question: it.question,
          answer: it.answer,
          subtopic: it.subtopic || undefined,
        });
      }
    });

    if (!docs.length) {
      return res
        .status(400)
        .json({ success: false, message: "Nothing valid to save.", errors });
    }

    const created = await Content.insertMany(docs);
    const breakdown = {};
    created.forEach((c) => (breakdown[c.type] = (breakdown[c.type] || 0) + 1));

    res
      .status(201)
      .json({ success: true, created: created.length, breakdown, errors });
  } catch (error) {
    console.error("commitImport error:", error);
    res
      .status(500)
      .json({
        success: false,
        message: "Import failed.",
        error: error.message,
      });
  }
};
