import { Router } from "express";
import {
  getStats,
  getAnalytics,
  getUsers,
  updateUser,
  deleteUser,
  getAllDestinations,
  toggleTrending,
  toggleFeatured,
  togglePublish,
  getReviews,
  toggleReviewApproval,
  getComments,
  toggleCommentApproval,
  deleteReviewReply,
  getTravelerPhotos,
} from "../controllers/admin.controller.js";
import { protect, requireAdmin } from "../middleware/auth.js";

const router = Router();
router.use(protect, requireAdmin);

router.get("/stats", getStats);
router.get("/analytics", getAnalytics);

router.get("/users", getUsers);
router.put("/users/:id", updateUser);
router.delete("/users/:id", deleteUser);

router.get("/destinations", getAllDestinations);
router.put("/destinations/:id/toggle-trending", toggleTrending);
router.put("/destinations/:id/toggle-featured", toggleFeatured);
router.put("/destinations/:id/toggle-publish", togglePublish);

router.get("/reviews", getReviews);
router.put("/reviews/:id/approve", toggleReviewApproval);

router.get("/comments", getComments);
router.put("/comments/:id/approve", toggleCommentApproval);

router.delete("/reviews/:id/replies/:replyId", deleteReviewReply);
router.get("/photos", getTravelerPhotos);

export default router;
