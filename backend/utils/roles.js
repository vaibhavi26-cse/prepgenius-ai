// One place that decides a user's role.
// Old accounts only have isAdmin=true (no role field) -> they count as "admin".
export const effectiveRole = (user) => {
  if (!user) return "student";
  if (user.role && user.role !== "student") return user.role; // faculty | admin
  return user.isAdmin ? "admin" : "student";
};

// Who counts as a student in queries. Old accounts have no "role" field in the database,
// so we exclude faculty/admin instead of asking for role === "student".
export const STUDENT_QUERY = { role: { $nin: ["faculty", "admin"] }, isAdmin: { $ne: true } };
