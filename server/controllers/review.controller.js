import Review from "../models/Review.js";
import Destination from "../models/Destination.js";

async function recalcRating(destId) {
  const reviews = await Review.find({ destination: destId, isApproved: true });
  const total = reviews.length;
  const avg = total ? reviews.reduce((s, r) => s + r.rating, 0) / total : 0;
  await Destination.findByIdAndUpdate(destId, {
    averageRating: Math.round(avg * 10) / 10,
    totalReviews: total,
  });
}

// GET /api/reviews/destination/:destId
export async function getReviews(req, res, next) {
  try {
    const reviews = await Review.find({
      destination: req.params.destId,
      isApproved: true,
    })
      .sort("-createdAt")
      .populate("user", "name avatar")
      .populate("replies.user", "name avatar");
    res.json({ reviews });
  } catch (err) {
    next(err);
  }
}

// POST /api/reviews/destination/:destId
export async function createReview(req, res, next) {
  try {
    const { rating, title, comment, visitedMonth, travelType } = req.body;
    const existing = await Review.findOne({
      destination: req.params.destId,
      user: req.user._id,
    });
    if (existing) {
      return res.status(409).json({ message: "You have already reviewed this destination" });
    }
    const review = await Review.create({
      destination: req.params.destId,
      user: req.user._id,
      rating,
      title,
      comment,
      visitedMonth,
      travelType,
    });
    await recalcRating(req.params.destId);
    const populated = await review.populate("user", "name avatar");
    res.status(201).json({ review: populated });
  } catch (err) {
    next(err);
  }
}

// PUT /api/reviews/:id
export async function updateReview(req, res, next) {
  try {
    const review = await Review.findOne({ _id: req.params.id, user: req.user._id });
    if (!review) return res.status(404).json({ message: "Review not found" });
    Object.assign(review, req.body);
    await review.save();
    await recalcRating(review.destination);
    res.json({ review });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/reviews/:id
export async function deleteReview(req, res, next) {
  try {
    const filter =
      req.user.role === "admin"
        ? { _id: req.params.id }
        : { _id: req.params.id, user: req.user._id };
    const review = await Review.findOneAndDelete(filter);
    if (!review) return res.status(404).json({ message: "Review not found" });
    await recalcRating(review.destination);
    res.json({ message: "Deleted" });
  } catch (err) {
    next(err);
  }
}

// POST /api/reviews/:id/helpful
export async function toggleHelpful(req, res, next) {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) return res.status(404).json({ message: "Not found" });
    const idx = review.helpfulVotes.indexOf(req.user._id);
    if (idx === -1) review.helpfulVotes.push(req.user._id);
    else review.helpfulVotes.splice(idx, 1);
    await review.save();
    res.json({ helpfulCount: review.helpfulVotes.length });
  } catch (err) {
    next(err);
  }
}

// POST /api/reviews/:id/reply
export async function addReply(req, res, next) {
  try {
    const { text, parentReplyId } = req.body;
    if (!text || text.trim().length === 0) {
      return res.status(400).json({ message: "Reply text is required" });
    }

    const review = await Review.findById(req.params.id);
    if (!review) return res.status(404).json({ message: "Review not found" });

    const newReply = {
      user: req.user._id,
      text: text.trim(),
      parentReplyId: parentReplyId || null,
    };

    review.replies.push(newReply);
    await review.save();

    // Re-fetch to populate the newly added reply user
    await review.populate("replies.user", "name avatar");
    
    // Return the specific newly added reply (it's the last one in the array)
    const addedReply = review.replies[review.replies.length - 1];

    res.status(201).json({ reply: addedReply });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/reviews/:id/reply/:replyId
export async function deleteReply(req, res, next) {
  try {
    const { id, replyId } = req.params;
    const review = await Review.findById(id);
    if (!review) return res.status(404).json({ message: "Review not found" });

    const replyIndex = review.replies.findIndex((r) => r._id.toString() === replyId);
    if (replyIndex === -1) return res.status(404).json({ message: "Reply not found" });

    if (
      req.user.role !== "admin" &&
      review.replies[replyIndex].user.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ message: "Not authorized" });
    }

    const getDescendants = (rId) => {
      let descendants = [];
      const children = review.replies.filter((r) => r.parentReplyId?.toString() === rId);
      for (const child of children) {
        descendants.push(child._id.toString());
        descendants = descendants.concat(getDescendants(child._id.toString()));
      }
      return descendants;
    };
    
    const idsToDelete = [replyId, ...getDescendants(replyId)];
    review.replies = review.replies.filter((r) => !idsToDelete.includes(r._id.toString()));
    
    await review.save();

    res.json({ message: "Reply and its nested replies deleted successfully" });
  } catch (err) {
    next(err);
  }
}
