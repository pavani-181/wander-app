import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema(
  {
    destination: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Destination",
      required: true,
    },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    title: { type: String, default: "" },
    comment: { type: String, required: true, minlength: 10, maxlength: 1000 },
    visitedMonth: { type: String, default: "" },
    travelType: {
      type: String,
      enum: ["Solo", "Couple", "Family", "Friends"],
      default: "Solo",
    },
    helpfulVotes: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    isApproved: { type: Boolean, default: true },
    replies: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        text: { type: String, required: true },
        parentReplyId: { type: mongoose.Schema.Types.ObjectId, default: null },
        createdAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

// Only 1 review per user per destination
reviewSchema.index({ destination: 1, user: 1 }, { unique: true });

export default mongoose.model("Review", reviewSchema);
