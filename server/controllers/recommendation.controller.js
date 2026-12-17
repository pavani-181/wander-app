import Destination from "../models/Destination.js";

// Weights for scoring
const WEIGHTS = {
  type: 40,
  season: 20,
  budget: 20,
  activities: 10,
  companions: 10,
};

const MONTH_TO_SEASON = {
  January: "winter", February: "winter", March: "summer", April: "summer",
  May: "summer", June: "summer", July: "monsoon", August: "monsoon",
  September: "monsoon", October: "monsoon", November: "winter", December: "winter"
};

export async function getRecommendations(req, res, next) {
  try {
    const pref = req.body; // { budget: {min, max}, types: [], month: "", activities: "", companions: "" }
    
    // Fetch all published destinations
    const destinations = await Destination.find({ isPublished: true });
    
    const results = [];

    for (const dest of destinations) {
      let score = 0;

      // 1. Type Match (Arrays)
      // Check if any of user's requested types are in the destination's tags
      const userTypes = Array.isArray(pref.types) ? pref.types : [pref.types].filter(Boolean);
      const destTags = dest.tags || [];
      const hasMatch = userTypes.some(t => destTags.includes(t));
      
      let typeScore = 0;
      if (hasMatch) {
        typeScore = 100;
        score += WEIGHTS.type;
      } else {
        // Evaluate partial overlap or completely different
        typeScore = 20;
        score += WEIGHTS.type * 0.2; // Baseline point
      }

      // 2. Season/Month Match
      const userSeason = MONTH_TO_SEASON[pref.month] || "winter";
      const destSeason = dest.bestSeason?.toLowerCase() || "winter";
      let seasonScore = 0;
      if (userSeason === destSeason) {
        seasonScore = 100;
        score += WEIGHTS.season;
      } else {
        seasonScore = 30;
        score += WEIGHTS.season * 0.3; // Adjacent/Suboptimal season
      }

      // 3. Budget Match
      const pMin = pref.budget?.min || 0;
      const pMax = pref.budget?.max || Infinity;
      const dMin = dest.budgetMin || 0;
      const dMax = dest.budgetMax || 99999;
      
      let budgetScore = 0;
      // Overlap calculation: max of mins must be less than min of maxes
      if (Math.max(pMin, dMin) <= Math.min(pMax, dMax)) {
        budgetScore = 100;
        score += WEIGHTS.budget;
      } else {
        budgetScore = 20;
        score += WEIGHTS.budget * 0.2;
      }

      // 4. Activities (Basic binary match)
      // For now, if user wants activities, prioritize destinations with 'attractions' length > 3
      let activityScore = 0;
      const hasLotsOfActivities = (dest.attractions?.length || 0) > 3;
      if (pref.activities === "yes" && hasLotsOfActivities) {
        activityScore = 100;
        score += WEIGHTS.activities;
      } else if (pref.activities === "no" && !hasLotsOfActivities) {
        activityScore = 100;
        score += WEIGHTS.activities;
      } else {
        activityScore = 50;
        score += WEIGHTS.activities * 0.5;
      }

      // 5. Companions Match
      // Simple heuristic based on companions
      let companionScore = 50;
      if (pref.companions === "Family") {
        if (dest.tags?.includes("city") || dest.tags?.includes("historical")) companionScore = 100;
      } else if (pref.companions === "Solo") {
        if (dest.tags?.includes("nature") || dest.tags?.includes("spiritual")) companionScore = 100;
      } else if (pref.companions === "Friends") {
        if (dest.tags?.includes("beach") || dest.tags?.includes("adventure")) companionScore = 100;
      } else if (pref.companions === "Couple") {
        if (dest.tags?.includes("nature") || dest.tags?.includes("beach")) companionScore = 100;
      }
      score += WEIGHTS.companions * (companionScore / 100);

      score = Math.round(score);

      // Generate visual bars for the frontend
      const bars = [
        { label: "Type match", value: typeScore },
        { label: "Season fit", value: seasonScore },
        { label: "Budget fit", value: budgetScore },
        { label: "Overall score", value: score },
      ];

      results.push({
        place: dest.name,
        match: score,
        detail: {
          country: dest.country || dest.name,
          region: dest.region,
          tags: dest.tags || [],
          summary: dest.summary,
        },
        _id: dest._id,
        img: dest.coverImage || `/images/${dest.slug}.jpg`,
        slug: dest.slug,
        bars
      });
    }

    // Sort by match score (descending)
    results.sort((a, b) => b.match - a.match);

    res.json({ recommendations: results.slice(0, 10) });
  } catch (err) {
    next(err);
  }
}
