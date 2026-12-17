import { Router } from "express";
import {
  getPlans,
  createPlan,
  getPlanByToken,
  updatePlan,
  deletePlan,
  generateShareToken,
} from "../controllers/plan.controller.js";
import { protect } from "../middleware/auth.js";

const router = Router();

router.get("/share/:token", getPlanByToken);
router.use(protect);
router.get("/", getPlans);
router.post("/", createPlan);
router.put("/:id", updatePlan);
router.delete("/:id", deletePlan);
router.post("/:id/share", generateShareToken);

export default router;
