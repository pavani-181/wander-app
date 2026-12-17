import fs from "fs";
import path from "path";
import Destination from "../models/Destination.js";
import { deleteFileFromUrl } from "../utils/fileUtils.js";

// GET /api/destinations
export async function getDestinations(req, res, next) {
  try {
    const { theme, search, page = 1, limit = 20 } = req.query;
    const filter = { isPublished: true };
    if (theme) filter.tags = { $in: [theme.toLowerCase()] };
    if (search) {
      const q = new RegExp(search, "i");
      filter.$or = [{ name: q }, { country: q }, { region: q }, { tags: q }];
    }
    const skip = (Number(page) - 1) * Number(limit);
    const [destinations, total] = await Promise.all([
      Destination.find(filter).sort("name").skip(skip).limit(Number(limit)),
      Destination.countDocuments(filter),
    ]);
    res.json({ destinations, total, page: Number(page), limit: Number(limit) });
  } catch (err) {
    next(err);
  }
}

// GET /api/destinations/trending
export async function getTrending(req, res, next) {
  try {
    const destinations = await Destination.find({ isTrending: true, isPublished: true })
      .sort("-viewCount")
      .limit(8);
    res.json({ destinations });
  } catch (err) {
    next(err);
  }
}

// GET /api/destinations/featured
export async function getFeatured(req, res, next) {
  try {
    const destinations = await Destination.find({ isFeatured: true, isPublished: true })
      .sort("name");
    res.json({ destinations });
  } catch (err) {
    next(err);
  }
}

// GET /api/destinations/:slug
export async function getDestinationBySlug(req, res, next) {
  try {
    const dest = await Destination.findOneAndUpdate(
      { slug: req.params.slug, isPublished: true },
      { $inc: { viewCount: 1 } },
      { new: true }
    ).populate("travelerPhotos.user", "name avatar");
    if (!dest) return res.status(404).json({ message: "Destination not found" });
    res.json({ destination: dest });
  } catch (err) {
    next(err);
  }
}

// POST /api/destinations (admin)
export async function createDestination(req, res, next) {
  try {
    const dest = await Destination.create(req.body);
    res.status(201).json({ destination: dest });
  } catch (err) {
    next(err);
  }
}

// PUT /api/destinations/:id (admin)
export async function updateDestination(req, res, next) {
  try {
    // Prevent admin from accidentally overwriting auto-calculated fields
    const { averageRating, totalReviews, viewCount, ...allowedFields } = req.body;
    
    const oldDest = await Destination.findById(req.params.id);
    if (!oldDest) return res.status(404).json({ message: "Not found" });

    const dest = await Destination.findByIdAndUpdate(req.params.id, allowedFields, {
      new: true,
      runValidators: true,
    });
    
    // Clean up old cover image if it was changed
    if (allowedFields.coverImage && oldDest.coverImage && allowedFields.coverImage !== oldDest.coverImage) {
      deleteFileFromUrl(oldDest.coverImage);
    }
    
    res.json({ destination: dest });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/destinations/:id (admin)
export async function deleteDestination(req, res, next) {
  try {
    const dest = await Destination.findByIdAndDelete(req.params.id);
    if (!dest) return res.status(404).json({ message: "Not found" });
    
    // Clean up associated physical files
    if (dest.coverImage) {
      deleteFileFromUrl(dest.coverImage);
    }
    if (dest.travelerPhotos && dest.travelerPhotos.length > 0) {
      dest.travelerPhotos.forEach((photo) => {
        if (photo.url) deleteFileFromUrl(photo.url);
      });
    }

    res.json({ message: "Deleted" });
  } catch (err) {
    next(err);
  }
}

// POST /api/destinations/:id/photos
export async function uploadTravelerPhoto(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No image file provided" });
    }

    const destId = req.params.id;
    const dest = await Destination.findById(destId);
    
    if (!dest) {
      return res.status(404).json({ message: "Destination not found" });
    }

    if (dest.travelerPhotos && dest.travelerPhotos.length >= 50) {
      // Clean up uploaded file since we're rejecting it
      fs.unlink(req.file.path, (err) => {
        if (err) console.error("Failed to clean up rejected photo:", err);
      });
      return res.status(400).json({ message: "Photo limit reached for this destination (max 50)" });
    }

    const photoUrl = `/uploads/destinations/${req.file.filename}`;
    
    const newPhoto = {
      url: photoUrl,
      user: req.user._id,
    };

    dest.travelerPhotos.push(newPhoto);
    await dest.save();

    await dest.populate("travelerPhotos.user", "name avatar");
    
    // Return the newly added photo
    const addedPhoto = dest.travelerPhotos[dest.travelerPhotos.length - 1];

    res.status(201).json({ photo: addedPhoto });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/destinations/:id/photos/:photoId
export async function deleteTravelerPhoto(req, res, next) {
  try {
    const dest = await Destination.findById(req.params.id);
    if (!dest) return res.status(404).json({ message: "Destination not found" });

    const photoIndex = dest.travelerPhotos.findIndex(
      (p) => p._id.toString() === req.params.photoId
    );

    if (photoIndex === -1) {
      return res.status(404).json({ message: "Photo not found" });
    }

    const photo = dest.travelerPhotos[photoIndex];

    // Check authorization: only the uploader or an admin can delete
    if (photo.user.toString() !== req.user._id && req.user.role !== "admin") {
      return res.status(403).json({ message: "Not authorized to delete this photo" });
    }

    // Remove photo from array
    dest.travelerPhotos.splice(photoIndex, 1);
    await dest.save();

    // Delete the physical file
    if (photo.url) {
      const filename = path.basename(photo.url);
      const filepath = path.join(process.cwd(), "public", "uploads", "destinations", filename);
      fs.unlink(filepath, (err) => {
        if (err && err.code !== 'ENOENT') {
          console.error("Failed to delete physical photo file:", err);
        }
      });
    }

    res.json({ message: "Photo deleted successfully" });
  } catch (err) {
    next(err);
  }
}
