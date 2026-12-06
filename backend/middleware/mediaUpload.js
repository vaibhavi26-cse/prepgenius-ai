import multer from "multer";

const allowed = /\.(mp4|webm|mov|pdf|docx|txt|md)$/i;

const fileFilter = (req, file, cb) => {
  if (allowed.test(file.originalname)) cb(null, true);
  else cb(new Error("Allowed: MP4/WebM/MOV videos or PDF/DOCX/TXT/MD documents."), false);
};

export default multer({
  storage: multer.memoryStorage(),
  fileFilter,
  limits: { fileSize: 100 * 1024 * 1024 }, // 100 MB
});