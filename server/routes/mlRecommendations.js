import { Router } from "express";
import { getMLRecommendations } from "../controllers/mlRecommendation.controller.js";

const router = Router();

// POST /api/ml-recommendations
// Accepts Plan page form inputs and returns top 3 KNN-based recommendations
router.post("/", getMLRecommendations);

export default router;
