import { execFile } from "child_process";
import path from "path";
import { fileURLToPath } from "url";
import Destination from "../models/Destination.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Map the Plan page's month input to the ML model's season categories
const MONTH_TO_SEASON = {
  January: "winter", February: "winter", March: "summer", April: "summer",
  May: "summer", June: "summer", July: "monsoon", August: "monsoon",
  September: "monsoon", October: "monsoon", November: "winter", December: "winter"
};

// Map budget range to budget level for the ML model
function budgetToLevel(budget) {
  const max = budget?.max ?? 50000;
  if (max <= 30000) return "low";
  if (max <= 80000) return "medium";
  return "high";
}

// Map companions to a popularity heuristic for the ML model
function companionsToPopularity(companions) {
  switch (companions) {
    case "Solo": return "least";
    case "Couple": return "average";
    case "Family": return "most";
    case "Friends": return "most";
    default: return "average";
  }
}

export async function getMLRecommendations(req, res, next) {
  try {
    const pref = req.body;

    // Transform Plan page form data → ML model input
    const mlInput = {
      budget: budgetToLevel(pref.budget),
      type: (Array.isArray(pref.types) && pref.types.length > 0)
        ? pref.types[0].toLowerCase()
        : "nature",
      season: MONTH_TO_SEASON[pref.month] || "winter",
      activities: pref.activities || "no",
      popularity: companionsToPopularity(pref.companions)
    };

    const scriptPath = path.resolve(__dirname, "../../ML/ml_recommend.py");
    const inputArg = JSON.stringify(mlInput);

    const result = await new Promise((resolve, reject) => {
      execFile(
        "python",
        [scriptPath, inputArg],
        { timeout: 30000, maxBuffer: 1024 * 1024 },
        (error, stdout, stderr) => {
          if (error) {
            // If 'python' doesn't work, try 'python3'
            execFile(
              "python3",
              [scriptPath, inputArg],
              { timeout: 30000, maxBuffer: 1024 * 1024 },
              (error2, stdout2, stderr2) => {
                if (error2) {
                  reject(new Error(
                    `Python execution failed.\nError: ${error2.message}\nStderr: ${stderr2 || stderr}`
                  ));
                  return;
                }
                try {
                  resolve(JSON.parse(stdout2));
                } catch (parseErr) {
                  reject(new Error(`Failed to parse ML output: ${stdout2}`));
                }
              }
            );
            return;
          }
          try {
            resolve(JSON.parse(stdout));
          } catch (parseErr) {
            reject(new Error(`Failed to parse ML output: ${stdout}`));
          }
        }
      );
    });

    if (result.error) {
      return res.status(500).json({ error: result.error });
    }

    if (result.recommendations && result.recommendations.length > 0) {
      const places = result.recommendations.map(r => r.place);
      const destinations = await Destination.find({ name: { $in: places } });
      
      const destMap = {};
      destinations.forEach(d => {
        destMap[d.name] = d;
      });
      
      result.recommendations = result.recommendations.map(rec => {
        const d = destMap[rec.place];
        if (d) {
          rec._id = d._id;
          rec.img = d.coverImage || `/images/${d.slug}.jpg`;
          rec.slug = d.slug;
        } else {
          const tempSlug = rec.place.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
          rec.img = `/images/${tempSlug}.jpg`;
          rec.slug = tempSlug;
        }
        return rec;
      });
    }

    res.json(result);
  } catch (err) {
    console.error("ML Recommendation error:", err.message);
    res.status(500).json({
      error: "ML model failed to generate recommendations. Please ensure Python and required packages (pandas, scikit-learn) are installed."
    });
  }
}
