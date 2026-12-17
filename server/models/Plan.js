import mongoose from "mongoose";
import crypto from "crypto";

const planSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    destinations: [
      { type: mongoose.Schema.Types.ObjectId, ref: "Destination" },
    ],
    itinerary: [
      {
        destination: { type: mongoose.Schema.Types.ObjectId, ref: "Destination" },
        days: { type: Number, default: 1 },
        notes: { type: String, default: "" },
      },
    ],
    totalDays: { type: Number, default: 0 },
    coverImage: { type: String },
    startDate: { type: Date },
    endDate: { type: Date },
    budget: { type: Number, default: 0 },
    notes: { type: String, default: "" },
    isPublic: { type: Boolean, default: false },
    shareToken: {
      type: String,
      default: () => crypto.randomBytes(8).toString("hex"),
    },
    status: {
      type: String,
      enum: ["Planning", "Confirmed", "Completed", "Cancelled"],
      default: "Planning",
    },
  },
  { timestamps: true }
);

export default mongoose.model("Plan", planSchema);
