// AES-256-GCM encryption for private profile data (phone, date of birth, photo).
// The key lives only in the server's environment (PROFILE_ENC_KEY), never in the database,
// so someone who only looks at the database (even the admin using MongoDB Atlas) sees unreadable text.
import crypto from "node:crypto";

const getKey = () => {
  const k = process.env.PROFILE_ENC_KEY;
  if (k && /^[0-9a-fA-F]{64}$/.test(k)) return Buffer.from(k, "hex");
  if (!getKey.warned) { console.warn("⚠️  PROFILE_ENC_KEY is not set (64 hex characters). Using a key derived from JWT_SECRET for now."); getKey.warned = true; }
  return crypto.scryptSync(process.env.JWT_SECRET || "dev-secret", "prepgenius-profile", 32);
};

export const encrypt = (plain) => {
  if (plain === undefined || plain === null || plain === "") return "";
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv("aes-256-gcm", getKey(), iv);
  const enc = Buffer.concat([c.update(String(plain), "utf8"), c.final()]);
  return "v1:" + Buffer.concat([iv, c.getAuthTag(), enc]).toString("base64");
};

export const decrypt = (blob) => {
  if (!blob || !blob.startsWith("v1:")) return "";
  try {
    const raw = Buffer.from(blob.slice(3), "base64");
    const d = crypto.createDecipheriv("aes-256-gcm", getKey(), raw.subarray(0, 12));
    d.setAuthTag(raw.subarray(12, 28));
    return Buffer.concat([d.update(raw.subarray(28)), d.final()]).toString("utf8");
  } catch { return ""; }
};
