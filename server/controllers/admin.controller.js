import User from "../models/User.js";
import Destination from "../models/Destination.js";
import Review from "../models/Review.js";
import Blog from "../models/Blog.js";
import Comment from "../models/Comment.js";

// GET /api/admin/stats
export async function getStats(req, res, next) {
  try {
    const [users, destinations, reviews, blogs] = await Promise.all([
      User.countDocuments(),
      Destination.countDocuments(),
      Review.countDocuments(),
      Blog.countDocuments(),
    ]);
    const now = new Date();
    const weekAgo = new Date(now - 7 * 24 * 60 * 60 * 1000);
    const [newUsers, newReviews] = await Promise.all([
      User.countDocuments({ createdAt: { $gte: weekAgo } }),
      Review.countDocuments({ createdAt: { $gte: weekAgo } }),
    ]);
    res.json({ users, destinations, reviews, blogs, newUsers, newReviews });
  } catch (err) {
    next(err);
  }
}

// GET /api/admin/analytics
export async function getAnalytics(req, res, next) {
  try {
    const months = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      months.push({ year: d.getFullYear(), month: d.getMonth() + 1 });
    }

    const [signupData, viewData] = await Promise.all([
      User.aggregate([
        { $group: { _id: { year: { $year: "$createdAt" }, month: { $month: "$createdAt" } }, count: { $sum: 1 } } },
      ]),
      Destination.aggregate([
        { $group: { _id: null, total: { $sum: "$viewCount" } } },
      ]),
    ]);

    const signupMap = {};
    signupData.forEach((d) => { signupMap[`${d._id.year}-${d._id.month}`] = d.count; });

    const analytics = months.map((m) => ({
      label: `${m.year}-${String(m.month).padStart(2, "0")}`,
      signups: signupMap[`${m.year}-${m.month}`] || 0,
    }));

    const topDests = await Destination.find().sort("-viewCount").limit(10).select("name viewCount");

    res.json({ analytics, topDestinations: topDests });
  } catch (err) {
    next(err);
  }
}

// GET /api/admin/users
export async function getUsers(req, res, next) {
  try {
    const { page = 1, limit = 20, search, role } = req.query;
    const filter = {};
    if (search) filter.$or = [{ name: new RegExp(search, "i") }, { email: new RegExp(search, "i") }];
    if (role) filter.role = role;
    const skip = (Number(page) - 1) * Number(limit);
    const [users, total] = await Promise.all([
      User.find(filter).select("-password -refreshToken").skip(skip).limit(Number(limit)).sort("-createdAt"),
      User.countDocuments(filter),
    ]);
    res.json({ users, total });
  } catch (err) {
    next(err);
  }
}

// PUT /api/admin/users/:id
export async function updateUser(req, res, next) {
  try {
    const { role, isBanned } = req.body;
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role, isBanned },
      { new: true }
    ).select("-password -refreshToken");
    res.json({ user });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/admin/users/:id
export async function deleteUser(req, res, next) {
  try {
    await User.findByIdAndDelete(req.params.id);
    res.json({ message: "User deleted" });
  } catch (err) {
    next(err);
  }
}

// GET /api/admin/destinations
export async function getAllDestinations(req, res, next) {
  try {
    const dests = await Destination.find().sort("name");
    res.json({ destinations: dests });
  } catch (err) {
    next(err);
  }
}

// PUT /api/admin/destinations/:id/toggle-trending
export async function toggleTrending(req, res, next) {
  try {
    const dest = await Destination.findById(req.params.id);
    if (!dest) return res.status(404).json({ message: "Not found" });
    dest.isTrending = !dest.isTrending;
    await dest.save();
    res.json({ isTrending: dest.isTrending });
  } catch (err) {
    next(err);
  }
}

// PUT /api/admin/destinations/:id/toggle-featured
export async function toggleFeatured(req, res, next) {
  try {
    const dest = await Destination.findById(req.params.id);
    if (!dest) return res.status(404).json({ message: "Not found" });
    dest.isFeatured = !dest.isFeatured;
    await dest.save();
    res.json({ isFeatured: dest.isFeatured });
  } catch (err) {
    next(err);
  }
}

// PUT /api/admin/destinations/:id/toggle-publish
export async function togglePublish(req, res, next) {
  try {
    const dest = await Destination.findById(req.params.id);
    if (!dest) return res.status(404).json({ message: "Not found" });
    dest.isPublished = !dest.isPublished;
    await dest.save();
    res.json({ isPublished: dest.isPublished });
  } catch (err) {
    next(err);
  }
}


// GET /api/admin/reviews
export async function getReviews(req, res, next) {
  try {
    const { page = 1, limit = 20, status, sort, user, destination, rating } = req.query;
    const skip = (Number(page) - 1) * Number(limit);
    
    const filter = {};
    if (status === "approved") filter.isApproved = true;
    else if (status === "pending") filter.isApproved = false;

    if (rating && rating !== "all") filter.rating = Number(rating);

    if (user) {
      const users = await User.find({ name: new RegExp(user, "i") }).select("_id");
      filter.user = { $in: users.map(u => u._id) };
    }

    if (destination) {
      const dests = await Destination.find({ name: new RegExp(destination, "i") }).select("_id");
      filter.destination = { $in: dests.map(d => d._id) };
    }

    let sortObj = { createdAt: -1 };
    if (sort === "oldest") sortObj = { createdAt: 1 };
    else if (sort === "rating_desc") sortObj = { rating: -1 };
    else if (sort === "rating_asc") sortObj = { rating: 1 };

    const [reviews, total] = await Promise.all([
      Review.find(filter).sort(sortObj).skip(skip).limit(Number(limit))
        .populate("user", "name email")
        .populate("destination", "name")
        .populate("replies.user", "name email"),
      Review.countDocuments(filter),
    ]);
    res.json({ reviews, total });
  } catch (err) {
    next(err);
  }
}

// PUT /api/admin/reviews/:id/approve
export async function toggleReviewApproval(req, res, next) {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) return res.status(404).json({ message: "Not found" });
    review.isApproved = !review.isApproved;
    await review.save();
    res.json({ isApproved: review.isApproved });
  } catch (err) {
    next(err);
  }
}

// GET /api/admin/comments
export async function getComments(req, res, next) {
  try {
    const { page = 1, limit = 20, status, sort, user, blog } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const filter = {};
    if (status === "approved") filter.isApproved = true;
    else if (status === "pending") filter.isApproved = false;

    if (user) {
      const users = await User.find({ name: new RegExp(user, "i") }).select("_id");
      filter.user = { $in: users.map(u => u._id) };
    }

    if (blog) {
      const blogs = await Blog.find({ title: new RegExp(blog, "i") }).select("_id");
      filter.blog = { $in: blogs.map(b => b._id) };
    }

    let sortObj = { createdAt: -1 };
    if (sort === "oldest") sortObj = { createdAt: 1 };

    const [comments, total] = await Promise.all([
      Comment.find(filter).sort(sortObj).skip(skip).limit(Number(limit))
        .populate("user", "name email")
        .populate("blog", "title")
        .populate("replies.user", "name email"),
      Comment.countDocuments(filter),
    ]);
    res.json({ comments, total });
  } catch (err) {
    next(err);
  }
}

// PUT /api/admin/comments/:id/approve
export async function toggleCommentApproval(req, res, next) {
  try {
    const comment = await Comment.findById(req.params.id);
    if (!comment) return res.status(404).json({ message: "Not found" });
    comment.isApproved = !comment.isApproved;
    await comment.save();
    res.json({ isApproved: comment.isApproved });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/admin/reviews/:id/replies/:replyId
export async function deleteReviewReply(req, res, next) {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) return res.status(404).json({ message: "Review not found" });

    const replyIndex = review.replies.findIndex(
      (r) => r._id.toString() === req.params.replyId
    );

    if (replyIndex === -1) return res.status(404).json({ message: "Reply not found" });

    review.replies.splice(replyIndex, 1);
    await review.save();
    
    res.json({ message: "Reply deleted" });
  } catch (err) {
    next(err);
  }
}

// GET /api/admin/photos
export async function getTravelerPhotos(req, res, next) {
  try {
    const photos = await Destination.aggregate([
      { $unwind: "$travelerPhotos" },
      {
        $lookup: {
          from: "users",
          localField: "travelerPhotos.user",
          foreignField: "_id",
          as: "uploader"
        }
      },
      { $unwind: { path: "$uploader", preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: "$travelerPhotos._id",
          url: "$travelerPhotos.url",
          createdAt: "$travelerPhotos.createdAt",
          destinationId: "$_id",
          destinationName: "$name",
          user: {
            _id: "$uploader._id",
            name: "$uploader.name",
            email: "$uploader.email"
          }
        }
      },
      { $sort: { createdAt: -1 } }
    ]);
    
    res.json({ photos });
  } catch (err) {
    next(err);
  }
}
