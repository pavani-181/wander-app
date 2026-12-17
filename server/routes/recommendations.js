import { Router } from "express";
import { getRecommendations } from "../controllers/recommendation.controller.js";

const router = Router();

// POST /api/recommendations
// Using POST so we can easily pass complex JSON preferences
router.post("/", getRecommendations);

export default router;
