import ChatMessage from "../models/ChatMessage.js";
import { logActivity } from "../utils/logActivity.js";
import { retrieveCourseContext, describeStudent } from "../services/ragContext.js";
import { adminFacts, facultyFacts, publicFacts, plainAnswer, quickPublicAnswer, PLATFORM_ABOUT } from "../services/assistantData.js";

const SYSTEM_INSTRUCTION = `You are the PrepGenius AI Assistant, embedded inside a student placement-prep platform.
You help students with DSA concepts, interview prep, resume advice, aptitude questions, and study planning.
Match your response length to the question: for greetings or small talk, reply briefly and warmly in 1-2 sentences.
Only go in-depth with structured explanations, examples, or study plans when the question actually asks for one.
Keep answers clear and encouraging. Use short paragraphs or bullet points for explanations when depth is needed.
If asked something totally unrelated to studies/careers/placements, politely redirect back to how you can help with prep.Never use LaTeX or dollar-sign math notation (like $O(n)$). Write complexity and formulas in plain text instead, e.g. "O(n log n)" not "$O(n \\log n)$".`;
// GET /api/ai/messages
export const getChatHistory = async (req, res) => {
  try {
    const messages = await ChatMessage.find({ user: req.user._id })
      .sort({ createdAt: 1 })
      .limit(200);
    res.status(200).json({ success: true, messages });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: "Failed to load chat history." });
  }
};

// ---- talking to Gemini (only used to WORD the answer; all numbers come from the database) ----
// same fast-first model list the other AI features use; if one is slow or busy we try the next
const MODELS = ["gemini-3.5-flash-lite", "gemini-3.5-flash"];
let pausedUntil = 0; // after a failure we skip the AI for a short time, so users get the plain answer at once instead of waiting
const askGemini = async (systemText, contents) => {
  if (Date.now() < pausedUntil) throw new Error("AI paused for a moment after a recent failure");
  let lastErr;
  for (const model of MODELS) {
    try {
      const r = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contents, systemInstruction: { parts: [{ text: systemText }] }, generationConfig: { temperature: 0.4, maxOutputTokens: 1500 } }),
          signal: AbortSignal.timeout(7000),
        },
      );
      const data = await r.json();
      if (!r.ok) throw new Error(data?.error?.message || `AI provider error (${r.status})`);
      const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join("");
      if (!text) throw new Error("Empty AI reply");
      return text;
    } catch (e) {
      lastErr = e;
      console.error(`Assistant: ${model} failed -> ${e.message}`);
    }
  }
  pausedUntil = Date.now() + 90 * 1000;
  throw lastErr;
};

const STAFF_RULES = `Answer ONLY from the FACTS below. Never invent numbers, names or courses. If the facts do not contain the answer, say you cannot see that information.
Be short and clear: a direct answer first, then a small list if it helps. Use plain, friendly words. No LaTeX. Mention 1 simple suggestion when the question is about patterns or students who need help.\nThe facts include anonymous profile statistics (gender, branch, semester, age group, college, city) as counts: use them for questions like "how many males". People who did not fill a field are counted under "Not shared".`;

const staffSystem = (role, facts) =>
  role === "admin"
    ? `You are the Admin Assistant of PrepGenius AI. You help the admin understand the whole platform: students, enrolments, which faculty teaches or created which course, doubts, and patterns among students.\n${STAFF_RULES}\n\nFACTS (live from the database):\n${JSON.stringify(facts)}`
    : `You are the Faculty Assistant of PrepGenius AI. You help a faculty member with ONLY their own courses, students and doubts.\n${STAFF_RULES}\n\nFACTS (live from the database):\n${JSON.stringify(facts)}`;

// POST /api/ai/messages   body: { message }
export const sendMessage = async (req, res) => {
  try {
    const { message } = req.body;
    if (!message || !message.trim()) {
      return res.status(400).json({ success: false, message: "Message is required." });
    }
    await ChatMessage.create({ user: req.user._id, role: "user", content: message });

    const recent = await ChatMessage.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(12).lean();
    recent.reverse();
    const contents = recent.map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] }));

    const role = req.user.role;
    let replyText;
    if (role === "admin" || role === "faculty") {
      const facts = role === "admin" ? await adminFacts() : await facultyFacts(req.user);
      try {
        replyText = await askGemini(staffSystem(role, facts), contents);
      } catch (err) {
        console.error("Assistant AI unavailable, using plain answer:", err.message);
        replyText = plainAnswer(role, message, facts);
      }
    } else {
      // student: study helper grounded in their own course notes
      const [hits, student] = await Promise.all([retrieveCourseContext(req.user._id, message, 3), describeStudent(req.user._id)]);
      let systemText = SYSTEM_INSTRUCTION;
      if (student.text) systemText += `\n\nSTUDENT CONTEXT (use it to personalise, do not recite it): ${student.text}`;
      if (hits.length) {
        systemText += "\n\nCOURSE MATERIAL from this student's PrepGenius courses. Prefer it when it answers the question, and say it comes from their course notes:\n" +
          hits.map((h, i) => `[${i + 1}] ${h.title} (${h.subject})\n${h.snippets.join(" ")}`).join("\n\n");
      }
      try {
        replyText = await askGemini(systemText, contents);
      } catch (err) {
        console.error("Assistant AI unavailable:", err.message);
        replyText = hits.length
          ? "I could not reach my AI brain just now 😅, but these items from your courses are closest to your question. Open them in Courses:\n" + hits.map((h) => `- **${h.title}**`).join("\n")
          : "I am a little busy right now. Please try again in a minute. Meanwhile you can open the notes in your course. 📚";
      }
      if (hits.length && !replyText.includes("closest to your question")) replyText += `\n\n📚 From your courses: ${hits.map((h) => h.title).join(" · ")}`;
    }

    const assistantMsg = await ChatMessage.create({ user: req.user._id, role: "assistant", content: replyText });
    await logActivity(req.user._id);
    res.status(200).json({ success: true, reply: assistantMsg });
  } catch (error) {
    console.error("sendMessage error:", error);
    res.status(500).json({ success: false, message: "Failed to get a response." });
  }
};

// POST /api/public/assistant  body: { message, history? }  — for visitors who have not logged in
const hits = new Map(); // simple per-IP limit (best effort)
export const publicAsk = async (req, res) => {
  try {
    const message = String(req.body?.message || "").trim().slice(0, 400);
    if (!message) return res.status(400).json({ success: false, message: "Message is required." });
    const ip = req.headers["x-forwarded-for"]?.split(",")[0] || req.ip || "x";
    const rec = hits.get(ip) || { n: 0, t: Date.now() };
    if (Date.now() - rec.t > 3600000) { rec.n = 0; rec.t = Date.now(); }
    if (++rec.n > 25) return res.status(429).json({ success: false, message: "Please log in or try again in a while." });
    hits.set(ip, rec);

    const facts = await publicFacts();
    const quick = quickPublicAnswer(message, facts);
    if (quick) return res.json({ success: true, reply: quick });
    const history = (Array.isArray(req.body?.history) ? req.body.history : []).slice(-6)
      .map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: String(m.content || "").slice(0, 500) }] }));
    const system = `You are the PrepGenius AI helper on the public website for visitors who have not logged in. Explain what the platform is, its features and the types of questions in it, in a friendly, simple way for students. Keep answers short. Use ONLY the information below, and tell the visitor to sign up (it is free) to try things. Do not answer unrelated questions; politely bring them back to PrepGenius.\n\nABOUT:\n${PLATFORM_ABOUT}\n\nLIVE FACTS:\n${JSON.stringify(facts)}`;
    let reply;
    try { reply = await askGemini(system, [...history, { role: "user", parts: [{ text: message }] }]); }
    catch (err) { console.error("Public assistant AI unavailable:", err.message); reply = plainAnswer("public", message, facts) + (facts.courses.length ? `\n\nCourses: ${facts.courses.map((c) => c.title).join(", ")}.` : ""); }
    res.json({ success: true, reply });
  } catch (e) { console.error("publicAsk:", e.message); res.status(500).json({ success: false, message: "Could not answer right now." }); }
};

// DELETE /api/ai/messages (optional: clear conversation)
export const clearChatHistory = async (req, res) => {
  try {
    await ChatMessage.deleteMany({ user: req.user._id });
    res.status(200).json({ success: true });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: "Failed to clear history." });
  }
};
