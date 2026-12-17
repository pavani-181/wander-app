import { Router } from "express";
import {
  getReviews,
  createReview,
  updateReview,
  deleteReview,
  toggleHelpful,
  addReply,
  deleteReply,
} from "../controllers/review.controller.js";
import { protect } from "../middleware/auth.js";

const router = Router();

router.get("/destination/:destId", getReviews);
router.post("/destination/:destId", protect, createReview);
router.put("/:id", protect, updateReview);
router.delete("/:id", protect, deleteReview);
router.post("/:id/helpful", protect, toggleHelpful);
router.post("/:id/reply", protect, addReply);
router.delete("/:id/reply/:replyId", protect, deleteReply);

export default router;
