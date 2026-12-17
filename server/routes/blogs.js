import { Router } from "express";
import {
  getBlogs,
  getBlogBySlug,
  createBlog,
  updateBlog,
  deleteBlog,
  getComments,
  addComment,
  deleteComment,
  toggleCommentLike,
  getBlogByIdAdmin,
  addReply,
  deleteReply,
} from "../controllers/blog.controller.js";
import { protect, requireAdmin } from "../middleware/auth.js";

const router = Router();

router.get("/", getBlogs);
router.get("/admin/:id", protect, requireAdmin, getBlogByIdAdmin);
router.get("/:slug", getBlogBySlug);
router.post("/", protect, requireAdmin, createBlog);
router.put("/:id", protect, requireAdmin, updateBlog);
router.delete("/:id", protect, requireAdmin, deleteBlog);
router.get("/:id/comments", getComments);
router.post("/:id/comments", protect, addComment);
router.delete("/comments/:id", protect, deleteComment);
router.post("/comments/:id/like", protect, toggleCommentLike);
router.post("/comments/:id/reply", protect, addReply);
router.delete("/comments/:commentId/reply/:replyId", protect, deleteReply);

export default router;
