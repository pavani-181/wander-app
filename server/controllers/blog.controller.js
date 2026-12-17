import Blog from "../models/Blog.js";
import Comment from "../models/Comment.js";
import { deleteFileFromUrl } from "../utils/fileUtils.js";

// GET /api/blogs
export async function getBlogs(req, res, next) {
  try {
    const { page = 1, limit = 12, tag, category } = req.query;
    const filter = { isPublished: true };
    if (tag) filter.tags = tag;
    if (category) filter.category = category;
    const skip = (Number(page) - 1) * Number(limit);
    const [blogs, total] = await Promise.all([
      Blog.find(filter)
        .sort("-publishedAt")
        .skip(skip)
        .limit(Number(limit))
        .populate("author", "name avatar"),
      Blog.countDocuments(filter),
    ]);
    res.json({ blogs, total, page: Number(page) });
  } catch (err) {
    next(err);
  }
}

// GET /api/blogs/:slug
export async function getBlogBySlug(req, res, next) {
  try {
    const blog = await Blog.findOneAndUpdate(
      { slug: req.params.slug, isPublished: true },
      { $inc: { views: 1 } },
      { new: true }
    )
      .populate("author", "name avatar")
      .populate("relatedDestinations", "name slug coverImage country");
    if (!blog) return res.status(404).json({ message: "Blog not found" });
    res.json({ blog });
  } catch (err) {
    next(err);
  }
}

// GET /api/blogs/admin/:id (admin only)
export async function getBlogByIdAdmin(req, res, next) {
  try {
    const blog = await Blog.findById(req.params.id);
    if (!blog) return res.status(404).json({ message: "Blog not found" });
    res.json({ blog });
  } catch (err) {
    next(err);
  }
}

// POST /api/blogs (admin)
export async function createBlog(req, res, next) {
  try {
    const blog = await Blog.create({ ...req.body, author: req.user._id });
    res.status(201).json({ blog });
  } catch (err) {
    next(err);
  }
}

// PUT /api/blogs/:id (admin)
export async function updateBlog(req, res, next) {
  try {
    const oldBlog = await Blog.findById(req.params.id);
    if (!oldBlog) return res.status(404).json({ message: "Not found" });

    const blog = await Blog.findByIdAndUpdate(req.params.id, req.body, { new: true });
    
    // Clean up old cover image if changed
    if (req.body.coverImage && oldBlog.coverImage && req.body.coverImage !== oldBlog.coverImage) {
      deleteFileFromUrl(oldBlog.coverImage);
    }

    res.json({ blog });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/blogs/:id (admin)
export async function deleteBlog(req, res, next) {
  try {
    const blog = await Blog.findByIdAndDelete(req.params.id);
    if (!blog) return res.status(404).json({ message: "Not found" });

    // Clean up associated physical file
    if (blog.coverImage) {
      deleteFileFromUrl(blog.coverImage);
    }

    await Comment.deleteMany({ blog: req.params.id });
    res.json({ message: "Deleted" });
  } catch (err) {
    next(err);
  }
}

// GET /api/blogs/:id/comments
export async function getComments(req, res, next) {
  try {
    const comments = await Comment.find({
      blog: req.params.id,
      isApproved: true,
    })
      .sort("createdAt")
      .populate("user", "name avatar")
      .populate("replies.user", "name avatar");
    res.json({ comments });
  } catch (err) {
    next(err);
  }
}

// POST /api/blogs/:id/comments
export async function addComment(req, res, next) {
  try {
    const comment = await Comment.create({
      blog: req.params.id,
      user: req.user._id,
      text: req.body.text,
    });
    const populated = await comment.populate("user", "name avatar");
    res.status(201).json({ comment: populated });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/blogs/comments/:id
export async function deleteComment(req, res, next) {
  try {
    const filter =
      req.user.role === "admin"
        ? { _id: req.params.id }
        : { _id: req.params.id, user: req.user._id };
    await Comment.findOneAndDelete(filter);
    res.json({ message: "Deleted" });
  } catch (err) {
    next(err);
  }
}

// POST /api/blogs/comments/:id/like
export async function toggleCommentLike(req, res, next) {
  try {
    const comment = await Comment.findById(req.params.id);
    if (!comment) return res.status(404).json({ message: "Not found" });
    const idx = comment.likes.indexOf(req.user._id);
    if (idx === -1) comment.likes.push(req.user._id);
    else comment.likes.splice(idx, 1);
    await comment.save();
    res.json({ likeCount: comment.likes.length });
  } catch (err) {
    next(err);
  }
}

// POST /api/blogs/comments/:id/reply
export async function addReply(req, res, next) {
  try {
    const comment = await Comment.findById(req.params.id);
    if (!comment) return res.status(404).json({ message: "Not found" });

    const reply = {
      user: req.user._id,
      text: req.body.text,
      parentReplyId: req.body.parentReplyId || null,
    };

    comment.replies.push(reply);
    await comment.save();

    const populatedComment = await Comment.findById(comment._id).populate(
      "replies.user",
      "name avatar"
    );

    const newReply = populatedComment.replies[populatedComment.replies.length - 1];
    res.status(201).json({ reply: newReply });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/blogs/comments/:commentId/reply/:replyId
export async function deleteReply(req, res, next) {
  try {
    const { commentId, replyId } = req.params;
    const comment = await Comment.findById(commentId);
    if (!comment) return res.status(404).json({ message: "Comment not found" });

    const replyIndex = comment.replies.findIndex((r) => r._id.toString() === replyId);
    if (replyIndex === -1) return res.status(404).json({ message: "Reply not found" });

    if (
      req.user.role !== "admin" &&
      comment.replies[replyIndex].user.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ message: "Not authorized" });
    }

    const getDescendants = (id) => {
      let descendants = [];
      const children = comment.replies.filter((r) => r.parentReplyId?.toString() === id);
      for (const child of children) {
        descendants.push(child._id.toString());
        descendants = descendants.concat(getDescendants(child._id.toString()));
      }
      return descendants;
    };
    
    const idsToDelete = [replyId, ...getDescendants(replyId)];
    comment.replies = comment.replies.filter((r) => !idsToDelete.includes(r._id.toString()));
    
    await comment.save();

    res.json({ message: "Reply and its nested replies deleted successfully" });
  } catch (err) {
    next(err);
  }
}
