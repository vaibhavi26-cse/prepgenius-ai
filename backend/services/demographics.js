// Anonymous class statistics from student profiles (counts only; no phone, photo or exact birth date ever leaves here).
import User from "../models/User.js";
import { decrypt } from "../utils/crypto.js";

// `students` = evaluated students (from evaluateAll) so we can also show average readiness per group
export const computeDemographics = async (students) => {
  const byId = new Map(students.map((s) => [String(s._id), s]));
  const users = await User.find({ _id: { $in: [...byId.keys()] } }).select("+gender +dobEnc").lean();

  const ageBand = (dobEnc) => {
    const d = new Date(decrypt(dobEnc));
    if (Number.isNaN(d.getTime())) return "Not shared";
    const a = Math.floor((Date.now() - d.getTime()) / (365.25 * 86400000));
    return a <= 19 ? "19 or younger" : a <= 21 ? "20 to 21" : a <= 23 ? "22 to 23" : "24 or older";
  };
  const group = (keyFn, limit = 8) => {
    const m = new Map();
    users.forEach((u) => {
      const k = (keyFn(u) || "").toString().trim() || "Not shared";
      const e = m.get(k) || { label: k, count: 0, scored: 0, sum: 0, needsHelp: 0 };
      const st = byId.get(String(u._id));
      e.count += 1;
      if (st && typeof st.readiness === "number") { e.scored += 1; e.sum += st.readiness; }
      if (st?.segment === "Needs help") e.needsHelp += 1;
      m.set(k, e);
    });
    return [...m.values()].sort((a, b) => b.count - a.count).slice(0, limit)
      .map((e) => ({ label: e.label, count: e.count, avgReadiness: e.scored ? Math.round(e.sum / e.scored) : null, needsHelp: e.needsHelp }));
  };
  return {
    total: users.length,
    gender: group((u) => u.gender),
    branch: group((u) => u.branch),
    semester: group((u) => (u.semester ? `Semester ${u.semester}` : "")),
    age: group((u) => ageBand(u.dobEnc)),
    college: group((u) => u.college),
    city: group((u) => u.location),
  };
};
