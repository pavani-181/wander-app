import mongoose from "mongoose";

const destinationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    emoji: { type: String, default: "📍" },
    region: String,
    country: String,
    bestSeason: String,
    budgetRange: String,
    budgetMin: { type: Number, default: 0 },
    budgetMax: { type: Number, default: 99999 },
    tags: [String],
    summary: String,
    longDescription: String,
    attractions: [String],
    coordinates: { lat: Number, lon: Number },
    coverImage: String,
    images: [String],
    travelerPhotos: [
      {
        url: { type: String, required: true },
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        createdAt: { type: Date, default: Date.now },
      }
    ],
    themes: [String],
    difficulty: String,
    duration: { min: Number, max: Number },
    highlights: [String],
    itinerary: [
      {
        day: Number,
        title: String,
        activities: [String],
        meals: String,
        accommodation: String,
      },
    ],
    transportOptions: {
      flight: { type: Boolean, default: false },
      train: { type: Boolean, default: false },
      bus: { type: Boolean, default: false },
    },
    nearestAirport: String,
    nearestRailway: String,
    averageRating: { type: Number, default: 0 },
    totalReviews: { type: Number, default: 0 },
    viewCount: { type: Number, default: 0 },
    isTrending: { type: Boolean, default: false },
    isFeatured: { type: Boolean, default: false },
    isPublished: { type: Boolean, default: true },
  },
  { timestamps: true }
);

destinationSchema.index({ tags: 1 });
destinationSchema.index({ isTrending: 1 });
destinationSchema.index({ isFeatured: 1 });

export default mongoose.model("Destination", destinationSchema);
