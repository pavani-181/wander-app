import Plan from "../models/Plan.js";
import crypto from "crypto";

// GET /api/plans
export async function getPlans(req, res, next) {
  try {
    const plans = await Plan.find({ user: req.user._id })
      .sort("-createdAt")
      .populate("destinations", "name slug coverImage country")
      .populate("itinerary.destination", "name slug coverImage country");
    res.json({ plans });
  } catch (err) {
    next(err);
  }
}

// POST /api/plans
export async function createPlan(req, res, next) {
  try {
    const payload = { ...req.body, user: req.user._id };
    if (payload.itinerary && Array.isArray(payload.itinerary)) {
      payload.totalDays = payload.itinerary.reduce((acc, curr) => acc + Number(curr.days || 0), 0);
    }
    let plan = await Plan.create(payload);
    plan = await plan.populate("destinations", "name slug coverImage country");
    plan = await plan.populate("itinerary.destination", "name slug coverImage country");
    res.status(201).json({ plan });
  } catch (err) {
    next(err);
  }
}

// GET /api/plans/share/:token
export async function getPlanByToken(req, res, next) {
  try {
    const plan = await Plan.findOne({
      shareToken: req.params.token,
      isPublic: true,
    })
      .populate("destinations", "name slug coverImage country")
      .populate("itinerary.destination", "name slug coverImage country");
    if (!plan) return res.status(404).json({ message: "Plan not found" });
    res.json({ plan });
  } catch (err) {
    next(err);
  }
}

// PUT /api/plans/:id
export async function updatePlan(req, res, next) {
  try {
    const payload = { ...req.body };
    if (payload.itinerary && Array.isArray(payload.itinerary)) {
      payload.totalDays = payload.itinerary.reduce((acc, curr) => acc + Number(curr.days || 0), 0);
    }
    
    const plan = await Plan.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      payload,
      { new: true }
    )
      .populate("destinations", "name slug coverImage country")
      .populate("itinerary.destination", "name slug coverImage country");
    if (!plan) return res.status(404).json({ message: "Not found" });
    res.json({ plan });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/plans/:id
export async function deletePlan(req, res, next) {
  try {
    await Plan.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    res.json({ message: "Deleted" });
  } catch (err) {
    next(err);
  }
}

// POST /api/plans/:id/share
export async function generateShareToken(req, res, next) {
  try {
    const plan = await Plan.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { shareToken: crypto.randomBytes(8).toString("hex"), isPublic: true },
      { new: true }
    );
    if (!plan) return res.status(404).json({ message: "Not found" });
    res.json({ shareToken: plan.shareToken });
  } catch (err) {
    next(err);
  }
}
