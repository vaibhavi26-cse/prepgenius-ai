import streamifier from "streamifier";
import mammoth from "mammoth";
import cloudinary from "../config/cloudinary.js";

// POST /api/upload/video  (admin) — upload a video file to Cloudinary
export const uploadVideo = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: "No file uploaded." });
    if (!req.file.mimetype.startsWith("video/")) {
      return res.status(400).json({ success: false, message: "Please choose a video file (MP4, WebM or MOV)." });
    }
    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { resource_type: "video", folder: "prepgenius/videos" },
        (err, r) => (r ? resolve(r) : reject(err))
      );
      streamifier.createReadStream(req.file.buffer).pipe(stream);
    });
    res.json({
      success: true,
      url: result.secure_url,
      duration: result.duration, // seconds
      originalName: req.file.originalname,
      size: req.file.size,
    });
  } catch (error) {
    console.error("uploadVideo error:", error);
    res.status(500).json({ success: false, message: "Video upload failed.", error: error.message });
  }
};

// turn raw PDF text into readable markdown (paragraphs, headings, bullet points)
function toMarkdown(raw) {
  const lines = raw
    .replace(/\r/g, "")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => !/^--\s*\d+\s+of\s+\d+\s*--$/i.test(l));
  const out = [];
  let para = [];
  const flush = () => {
    if (para.length) { out.push(para.join(" ")); para = []; }
  };
  for (const l of lines) {
    if (!l) { flush(); continue; }
    if (/^(\d+[.)]|[-•*])\s+/.test(l)) { flush(); out.push(l.replace(/^[•*]\s+/, "- ")); continue; }
    const isHeading =
      l.length < 60 && !/[.,;:]$/.test(l) && /^[A-Z0-9]/.test(l) && l.split(" ").length <= 8;
    if (isHeading) { flush(); out.push("## " + l); continue; }
    para.push(l);
  }
  flush();
  return out.join("\n\n");
}

// POST /api/upload/extract  (admin) — read a PDF/DOCX/TXT and return note text
export const extractNoteText = async (req, res) => {
  try {
    const f = req.file;
    if (!f) return res.status(400).json({ success: false, message: "No file uploaded." });
    const name = f.originalname.toLowerCase();
    let text = "";

    if (name.endsWith(".pdf")) {
      const { PDFParse } = await import("pdf-parse");
      const parser = new PDFParse({ data: f.buffer });
      const r = await parser.getText();
      await parser.destroy();
      text = toMarkdown(r.text);
    } else if (name.endsWith(".docx")) {
      const r = await mammoth.convertToMarkdown({ buffer: f.buffer });
      text = r.value;
    } else if (name.endsWith(".txt") || name.endsWith(".md")) {
      text = f.buffer.toString("utf-8");
    } else {
      return res.status(400).json({ success: false, message: "Please upload a PDF, DOCX, TXT or MD file." });
    }

    if (!text.trim()) {
      return res.status(422).json({ success: false, message: "No readable text found (is it a scanned PDF?)." });
    }
    const title = f.originalname.replace(/\.[^/.]+$/, "").replace(/[_-]+/g, " ");
    res.json({ success: true, text: text.trim(), title });
  } catch (error) {
    console.error("extractNoteText error:", error);
    res.status(500).json({ success: false, message: "Couldn't read that file." });
  }
};