import { Router } from "express";
import {
  getDestinations,
  getTrending,
  getFeatured,
  getDestinationBySlug,
  createDestination,
  updateDestination,
  deleteDestination,
  uploadTravelerPhoto,
  deleteTravelerPhoto,
} from "../controllers/destination.controller.js";
import { protect, requireAdmin } from "../middleware/auth.js";
import { uploadDestination } from "../middleware/upload.js";

const router = Router();

router.get("/", getDestinations);
router.get("/trending", getTrending);
router.get("/featured", getFeatured);
router.get("/:slug", getDestinationBySlug);
router.post("/", protect, requireAdmin, createDestination);
router.put("/:id", protect, requireAdmin, updateDestination);
router.delete("/:id", protect, requireAdmin, deleteDestination);
router.post("/:id/photos", protect, uploadDestination.single("photo"), uploadTravelerPhoto);
router.delete("/:id/photos/:photoId", protect, deleteTravelerPhoto);

export default router;
