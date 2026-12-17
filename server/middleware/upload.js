import multer from "multer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Ensure upload directories exist at server start
const AVATAR_DIR = path.join(__dirname, "..", "uploads", "avatars");
const DEST_DIR = path.join(__dirname, "..", "uploads", "destinations");
fs.mkdirSync(AVATAR_DIR, { recursive: true });
fs.mkdirSync(DEST_DIR, { recursive: true });

function fileFilter(_req, file, cb) {
  const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif"];
  if (allowed.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Only JPEG, PNG, WebP and GIF images are allowed"), false);
  }
}

const avatarStorage = multer.diskStorage({
  destination(_req, _file, cb) {
    cb(null, AVATAR_DIR);
  },
  filename(req, file, cb) {
    const userId = req.user?._id?.toString() || "unknown";
    const ext = path.extname(file.originalname).toLowerCase() || ".jpg";
    const filename = `${userId}-${Date.now()}${ext}`;
    cb(null, filename);
  },
});

export const uploadAvatar = multer({
  storage: avatarStorage,
  fileFilter,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2 MB
});

const destStorage = multer.diskStorage({
  destination(_req, _file, cb) {
    cb(null, DEST_DIR);
  },
  filename(req, file, cb) {
    const userId = req.user?._id?.toString() || "unknown";
    const ext = path.extname(file.originalname).toLowerCase() || ".jpg";
    const filename = `dest-${userId}-${Date.now()}${ext}`;
    cb(null, filename);
  },
});

export const uploadDestination = multer({
  storage: destStorage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB for destination images
});
