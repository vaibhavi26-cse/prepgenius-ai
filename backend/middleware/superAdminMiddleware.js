import { effectiveRole } from "../utils/roles.js";

// Platform admin only (faculty are NOT allowed here)
const superAdminOnly = (req, res, next) => {
  if (req.user && effectiveRole(req.user) === "admin") return next();
  return res.status(403).json({ success: false, message: "Access denied. Platform admin only." });
};

export default superAdminOnly;
