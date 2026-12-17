import { useNavigate, useLocation } from "react-router-dom";
import { useState, useEffect } from "react";
import { toSlug } from "../utils/slug";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../components/Toast";
import api from "../services/api";
import DualRangeSlider from "../components/DualRangeSlider";

const capitalize = (str) => {
  if (!str) return "";
  return str.charAt(0).toUpperCase() + str.slice(1);
};

export default function PlannerPage({ form, setForm, recommendations, setRecommendations }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { showToast } = useToast();

  // ML Recommendations state
  const [mlRecommendations, setMlRecommendations] = useState([]);
  const [mlLoading, setMlLoading] = useState(false);
  const [mlError, setMlError] = useState(null);

  // Real-time debounce fetch
  useEffect(() => {
    const timer = setTimeout(async () => {
      try {
        const { data } = await api.post("/recommendations", form);
        setRecommendations(data.recommendations || []);
      } catch (err) {
        console.error("Failed to fetch recommendations", err);
      }
    }, 400); // 400ms debounce
    return () => clearTimeout(timer);
  }, [form, setRecommendations]);

  useEffect(() => {
    if (location.state?.type && location.state.autoSearch) {
      const updatedForm = { ...form, types: [location.state.type] };
      setForm(updatedForm);
      navigate("/plan", { replace: true, state: {} });
    }
  }, [location.state, form, setForm, navigate]);

  const monthOptions = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  const typeOptions = ["beach","nature","historical","temple","city","adventure"];
  const companionOptions = ["Solo", "Couple", "Family", "Friends"];

  async function handleSave(rec) {
    if (!user) { showToast("Log in to save a plan", "info"); navigate("/login"); return; }
    try {
      const payload = { 
        title: `Trip to ${rec.place}`, 
        notes: `${rec.detail?.summary || rec.place}`,
        coverImage: rec.img
      };
      
      if (rec._id) {
        payload.itinerary = [{ destination: rec._id, days: 1 }];
        payload.totalDays = 1;
      }
      
      if (form.budget && form.budget.max) {
        payload.budget = form.budget.max;
      }

      await api.post("/plans", payload);
      showToast(`Plan saved! ✓`, "success");
    } catch {
      showToast("Failed to save plan", "error");
    }
  }

  async function handleMLRecommendations() {
    setMlLoading(true);
    setMlError(null);
    setMlRecommendations([]);
    try {
      const { data } = await api.post("/ml-recommendations", form);
      if (data.error) {
        setMlError(data.error);
      } else {
        setMlRecommendations(data.recommendations || []);
      }
    } catch (err) {
      console.error("ML recommendation failed:", err);
      setMlError(
        err.response?.data?.error ||
        "Failed to get AI recommendations. Please try again."
      );
    } finally {
      setMlLoading(false);
    }
  }

  return (
    <section className="planner-layout">
      <div className="planner-sidebar">
        <h2>Build your ideal trip</h2>
        <p>Fill in your preferences and we will rank the best matches using smart scoring.</p>

        <div className="planner-field">
          <label style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}>
            <span>Budget Range</span>
            <span style={{ color: "#c2410c", fontWeight: "bold" }}>
              ₹{Number(form.budget?.min ?? 10000).toLocaleString()} – ₹{Number(form.budget?.max ?? 50000).toLocaleString()}{form.budget?.max === 150000 ? "+" : ""}
            </span>
          </label>
          <DualRangeSlider
            min={0}
            max={150000}
            step={5000}
            value={form.budget || { min: 10000, max: 50000 }}
            onChange={(newBudget) => setForm({ ...form, budget: newBudget })}
          />
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", color: "#888", marginTop: "8px" }}>
            <span>₹0</span>
            <span>₹150k+</span>
          </div>
        </div>
        <div className="planner-field">
          <label>Kind of place (Select multiple)</label>
          <div className="chip-grid three">
            {typeOptions.map((o) => {
              const isActive = form.types?.includes(o);
              return (
                <button
                  key={o}
                  className={isActive ? "chip active" : "chip"}
                  onClick={() => {
                    const newTypes = isActive
                      ? form.types.filter((t) => t !== o)
                      : [...(form.types || []), o];
                    setForm({ ...form, types: newTypes });
                  }}
                >
                  {capitalize(o)}
                </button>
              );
            })}
          </div>
        </div>
        <div className="planner-field">
          <label>Travel Month</label>
          <select
            className="premium-input"
            value={form.month || "January"}
            onChange={(e) => setForm({ ...form, month: e.target.value })}
            style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ccc" }}
          >
            {monthOptions.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>
        <div className="planner-field">
          <label>Travel Companions</label>
          <div className="chip-grid two">
            {companionOptions.map((o) => (
              <button key={o} className={form.companions === o ? "chip active" : "chip"} onClick={() => setForm({ ...form, companions: o })}>{o}</button>
            ))}
          </div>
        </div>
        <div className="planner-field">
          <label>Want activities?</label>
          <div className="chip-grid two">
            {["yes","no"].map((o) => (
              <button key={o} className={form.activities === o ? "chip active" : "chip"} onClick={() => setForm({ ...form, activities: o })}>{capitalize(o)}</button>
            ))}
          </div>
        </div>

        {/* ML Recommendations Button */}
        <button
          className="ml-recommend-btn"
          onClick={handleMLRecommendations}
          disabled={mlLoading}
        >
          {mlLoading ? (
            <>
              <span className="ml-spinner"></span>
              Analyzing with AI…
            </>
          ) : (
            <>
              <span className="ml-sparkle">✦</span>
              View AI-Powered Recommendations
            </>
          )}
        </button>
      </div>

      <div className="planner-results">
        {/* AI-Powered Recommendations Section */}
        {(mlRecommendations.length > 0 || mlLoading || mlError) && (
          <div className="ml-results-section" style={{ marginTop: 0, marginBottom: '36px' }}>
            <div className="results-top ml-results-header">
              <h2>
                <span className="ml-badge">✦ AI-Powered</span>
                KNN Model Recommendations
              </h2>
              <span>{mlRecommendations.length} destinations</span>
            </div>

            {mlError && (
              <div className="ml-error-card">
                <span className="ml-error-icon">⚠</span>
                <div>
                  <strong>ML Model Error</strong>
                  <p>{mlError}</p>
                </div>
              </div>
            )}

            {mlLoading && (
              <div className="ml-loading-card">
                <div className="ml-loading-dots">
                  <span></span><span></span><span></span>
                </div>
                <p>Running KNN algorithm on your preferences…</p>
              </div>
            )}

            {mlRecommendations.map((rec, index) => (
              <div key={rec.place} className="rec-card ml-rec-card">
                <div className="rec-top">
                  <div className="rec-image">
                    <img src={rec.img} alt={rec.place} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </div>
                  <div className="rec-main">
                    <div className="rec-line">
                      <div>
                        <div className="rec-rank ml-rank">
                          {index === 0 ? "✦ #1 AI pick" : `✦ #${index + 1} AI pick`}
                        </div>
                        <h3>{rec.place}</h3>
                        <p>Best in {capitalize(rec.season)} · {capitalize(rec.budget)} budget</p>
                      </div>
                      <div className="match-score ml-match">
                        {rec.distance !== undefined
                          ? `${Math.max(0, Math.round((1 - rec.distance / 5) * 100))}%`
                          : "—"}
                        <span>similarity</span>
                      </div>
                    </div>
                    <div className="rec-tags">
                      <span className={`tag ${rec.type}`}>{capitalize(rec.type)}</span>
                      <span className="tag">{rec.activities === "yes" ? "Activities" : "Relaxation"}</span>
                      <span className="tag">{capitalize(rec.popularity)} popularity</span>
                    </div>
                  </div>
                </div>
                <div className="rec-bars">
                  <div>
                    <div className="bar-label"><span>Type match</span><span>{capitalize(rec.type)}</span></div>
                    <div className="bar-track"><div className="bar-fill ml-bar-fill" style={{ width: "100%" }} /></div>
                  </div>
                  <div>
                    <div className="bar-label"><span>Season fit</span><span>{capitalize(rec.season)}</span></div>
                    <div className="bar-track"><div className="bar-fill ml-bar-fill" style={{ width: "100%" }} /></div>
                  </div>
                  <div>
                    <div className="bar-label"><span>KNN distance</span><span>{rec.distance ?? "—"}</span></div>
                    <div className="bar-track">
                      <div
                        className="bar-fill ml-bar-fill"
                        style={{ width: `${Math.max(10, Math.round((1 - (rec.distance || 0) / 5) * 100))}%` }}
                      />
                    </div>
                  </div>
                </div>
                <div className="rec-actions">
                  <button className="dark-btn" onClick={() => navigate(`/destinations/${rec.slug || toSlug(rec.place)}`)}>View details →</button>
                  <button className="light-btn" onClick={() => handleSave(rec)}>Save</button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="results-top">
          <h2>Recommended for you</h2>
          <span>{recommendations.length} destinations found</span>
        </div>
        {recommendations.map((rec, index) => (
          <div key={rec.place} className="rec-card">
            <div className="rec-top">
              <div className="rec-image">
                <img src={rec.img} alt={rec.place} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </div>
              <div className="rec-main">
                <div className="rec-line">
                  <div>
                    <div className="rec-rank">{index === 0 ? "#1 best match" : `#${index + 1}`}</div>
                    <h3>{rec.detail.country}</h3>
                    <p>{rec.detail.region}</p>
                  </div>
                  <div className="match-score">{rec.match}% <span>match</span></div>
                </div>
                <div className="rec-tags">
                  {rec.detail.tags.map((t) => (
                    <span key={t} className={`tag ${t}`}>{capitalize(t)}</span>
                  ))}
                </div>
              </div>
            </div>
            <div className="rec-bars">
              {rec.bars.map((bar) => (
                <div key={bar.label}>
                  <div className="bar-label"><span>{bar.label}</span><span>{bar.value}%</span></div>
                  <div className="bar-track"><div className="bar-fill" style={{ width: `${bar.value}%` }} /></div>
                </div>
              ))}
            </div>
            <div className="rec-actions">
              <button className="dark-btn" onClick={() => navigate(`/destinations/${rec.slug || toSlug(rec.place)}`)}>View details →</button>
              <button className="light-btn" onClick={() => handleSave(rec)}>Save</button>
            </div>
          </div>
        ))}


      </div>
    </section>
  );
}
