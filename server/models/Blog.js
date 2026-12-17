import mongoose from "mongoose";

const blogSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    excerpt: { type: String, default: "" },
    content: { type: String, default: "" }, // markdown
    coverImage: { type: String, default: "" },
    emoji: { type: String, default: "📝" },
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    tags: [String],
    category: { type: String, default: "General" },
    relatedDestinations: [
      { type: mongoose.Schema.Types.ObjectId, ref: "Destination" },
    ],
    views: { type: Number, default: 0 },
    isPublished: { type: Boolean, default: true },
    readTime: { type: String, default: "5 min read" },
    publishedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);


export default mongoose.model("Blog", blogSchema);
