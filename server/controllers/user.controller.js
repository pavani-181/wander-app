import User from "../models/User.js";
import Destination from "../models/Destination.js";
import Review from "../models/Review.js";
import Plan from "../models/Plan.js";
import bcrypt from "bcryptjs";
import { deleteFileFromUrl } from "../utils/fileUtils.js";

// GET /api/users/profile
export async function getProfile(req, res) {
  const user = await User.findById(req.user._id)
    .select("-password -refreshToken -verificationToken -resetPasswordToken")
    .populate("bookmarks", "name slug coverImage country");
  res.json({ user });
}

// PUT /api/users/profile
export async function updateProfile(req, res, next) {
  try {
    const { name, bio, avatar } = req.body;
    
    // Fetch old user to check if avatar changed
    const oldUser = await User.findById(req.user._id);

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { name, bio, avatar },
      { new: true, runValidators: true }
    ).select("-password -refreshToken");

    // If a new avatar is provided and it differs from the old one, clean up the old file
    if (avatar && oldUser.avatar && avatar !== oldUser.avatar) {
      deleteFileFromUrl(oldUser.avatar);
    }

    res.json({ user });
  } catch (err) {
    next(err);
  }
}

// PUT /api/users/change-password
export async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id);
    if (!(await user.comparePassword(currentPassword))) {
      return res.status(400).json({ message: "Current password is incorrect" });
    }
    user.password = newPassword;
    await user.save();
    res.json({ message: "Password changed successfully" });
  } catch (err) {
    next(err);
  }
}

// GET /api/users/bookmarks
export async function getBookmarks(req, res) {
  const user = await User.findById(req.user._id).populate(
    "bookmarks",
    "name slug coverImage country region tags averageRating"
  );
  res.json({ bookmarks: user.bookmarks });
}

// POST /api/users/bookmarks/:destId
export async function addBookmark(req, res, next) {
  try {
    const destExists = await Destination.exists({ _id: req.params.destId });
    if (!destExists) {
      return res.status(404).json({ message: "Destination not found" });
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $addToSet: { bookmarks: req.params.destId } },
      { new: true }
    );
    res.json({ bookmarks: user.bookmarks });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/users/bookmarks/:destId
export async function removeBookmark(req, res, next) {
  try {
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $pull: { bookmarks: req.params.destId } },
      { new: true }
    );
    res.json({ bookmarks: user.bookmarks });
  } catch (err) {
    next(err);
  }
}

// GET /api/users/plans
export async function getPlans(req, res) {
  const plans = await Plan.find({ user: req.user._id })
    .sort("-createdAt")
    .populate("destinations", "name slug coverImage country")
    .populate("itinerary.destination", "name slug coverImage country");
  res.json({ plans });
}

// GET /api/users/reviews
export async function getUserReviews(req, res) {
  const reviews = await Review.find({ user: req.user._id })
    .sort("-createdAt")
    .populate("destination", "name slug country")
    .limit(20);
  res.json({ reviews });
}
