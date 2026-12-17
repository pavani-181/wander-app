import { Router } from "express";
import path from "path";
import { protect } from "../middleware/auth.js";
import { uploadAvatar, uploadDestination } from "../middleware/upload.js";
import User from "../models/User.js";

const router = Router();

/**
 * POST /api/upload/avatar
 * Accepts a multipart form-data file field named "avatar".
 * Returns { url } — the public path to the uploaded file.
 * Also updates the user's avatar field in DB immediately.
 */
router.post(
  "/avatar",
  protect,
  uploadAvatar.single("avatar"),
  async (req, res, next) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      // Build a public URL path that the frontend can use
      const relativePath = `/uploads/avatars/${req.file.filename}`;

      // Persist to DB so the session reflects the new avatar
      await User.findByIdAndUpdate(req.user._id, { avatar: relativePath });

      res.json({ url: relativePath });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * POST /api/upload/destination
 * Accepts a multipart form-data file field named "image".
 * Returns { url } — the public path to the uploaded file.
 */
router.post(
  "/destination",
  protect,
  uploadDestination.single("image"),
  (req, res, next) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const relativePath = `/uploads/destinations/${req.file.filename}`;
      res.json({ url: relativePath });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
