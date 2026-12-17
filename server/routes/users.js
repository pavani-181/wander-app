import { Router } from "express";
import {
  getProfile,
  updateProfile,
  changePassword,
  getBookmarks,
  addBookmark,
  removeBookmark,
  getPlans,
  getUserReviews,
} from "../controllers/user.controller.js";
import { protect } from "../middleware/auth.js";

const router = Router();

router.use(protect);

router.get("/profile", getProfile);
router.put("/profile", updateProfile);
router.put("/change-password", changePassword);
router.get("/bookmarks", getBookmarks);
router.post("/bookmarks/:destId", addBookmark);
router.delete("/bookmarks/:destId", removeBookmark);
router.get("/plans", getPlans);
router.get("/reviews", getUserReviews);

export default router;
