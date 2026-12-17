import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../components/Toast";
import api from "../services/api";
import { placeDetails, heroImages } from "../data/places";
import { toSlug } from "../utils/slug";

export default function TripsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  
  const [plans, setPlans] = useState([]);
  const [bookmarks, setBookmarks] = useState([]);
  const [allDestinations, setAllDestinations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("plans"); // 'plans', 'bookmarks', or 'visited'
  const [editingPlan, setEditingPlan] = useState(null);

  useEffect(() => {
    if (!user) { setLoading(false); return; }
    fetchData();
  }, [user]);

  async function fetchData() {
    try {
      const [plansRes, bkRes, destRes] = await Promise.all([
        api.get("/users/plans"),
        api.get("/users/bookmarks"),
        api.get("/destinations?limit=200")
      ]);
      setPlans(plansRes.data.plans || []);
      setBookmarks(bkRes.data.bookmarks || []);
      setAllDestinations(destRes.data.destinations || []);
    } catch {
      setPlans([]);
      setBookmarks([]);
    } finally {
      setLoading(false);
    }
  }

  async function handleDeletePlan(id) {
    if (!window.confirm("Are you sure you want to delete this plan?")) return;
    try {
      await api.delete(`/plans/${id}`);
      setPlans(plans.filter(p => p._id !== id));
      showToast("Plan deleted", "success");
    } catch (err) {
      showToast("Failed to delete plan", "error");
    }
  }

  async function handleSharePlan(id) {
    try {
      const { data } = await api.post(`/plans/${id}/share`);
      const link = `${window.location.origin}/share/${data.shareToken}`;
      navigator.clipboard.writeText(link);
      showToast("Share link copied to clipboard!", "success");
    } catch (err) {
      showToast("Failed to share plan", "error");
    }
  }

  async function handleEditSubmit(e) {
    e.preventDefault();
    try {
      const updatedPlan = { ...editingPlan };
      
      if (updatedPlan.itinerary && updatedPlan.itinerary.length > 0) {
        // Filter out empty rows
        updatedPlan.itinerary = updatedPlan.itinerary.filter(stop => stop.destination && stop.destination !== "");
        
        updatedPlan.totalDays = updatedPlan.itinerary.reduce((acc, curr) => acc + Number(curr.days || 0), 0);
        
        updatedPlan.itinerary = updatedPlan.itinerary.map(stop => ({
          ...stop,
          destination: typeof stop.destination === 'object' && stop.destination !== null ? stop.destination._id : stop.destination
        }));
      }

      const { data } = await api.put(`/plans/${editingPlan._id}`, updatedPlan);
      setEditingPlan(null);
      showToast("Plan updated!", "success");
      fetchData();
    } catch (err) {
      console.error(err);
      showToast("Failed to update plan", "error");
    }
  }

  if (!user) {
    return (
      <section className="trips-empty-layout">
        <div className="trips-empty-hero">
          <div className="trips-empty-hero-content">
            <div className="trips-empty-icon">🌍</div>
            <h1>Your Journey Awaits</h1>
            <p>Sign in to save your favorite destinations, plan itineraries, and keep track of places you've visited.</p>
            <div className="trips-empty-actions">
              <Link to="/login" className="cta primary">Log in</Link>
              <Link to="/signup" className="cta secondary ghost-dark">Sign up free</Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const activePlans = plans.filter(p => p.status !== "Completed");
  const completedPlans = plans.filter(p => p.status === "Completed");

  const savedCount = bookmarks.length;
  const visitedCount = completedPlans.length; 
  const plannedCount = activePlans.length;

  const renderPlanCard = (plan) => {
    const hasItinerary = plan.itinerary && plan.itinerary.length > 0;
    
    let coverImg = plan.coverImage;
    if (!coverImg) {
      if (hasItinerary && plan.itinerary[0].destination) {
        const dest = plan.itinerary[0].destination;
        const local = placeDetails[dest.name] || {};
        coverImg = dest.coverImage || local.coverImage || heroImages[dest.name];
      } else if (plan.destinations && plan.destinations.length > 0) {
        const dest = plan.destinations[0];
        const local = placeDetails[dest.name] || {};
        coverImg = dest.coverImage || local.coverImage || heroImages[dest.name];
      }
    }
    
    if (!coverImg) {
      const placeName = plan.title.replace('Trip to ', '').trim();
      // Try exact match, or try to find a case-insensitive match in heroImages
      const exactMatch = heroImages[placeName];
      if (exactMatch) {
        coverImg = exactMatch;
      } else {
        const lowerName = placeName.toLowerCase();
        const key = Object.keys(heroImages).find(k => k.toLowerCase() === lowerName);
        coverImg = key ? heroImages[key] : heroImages.Goa;
      }
    }

    return (
      <div key={plan._id} className="plan-ticket">
        <div className="plan-ticket-img">
          <img
            src={coverImg}
            alt="Plan cover"
          />
          <span className={`plan-ticket-status ${plan.status.toLowerCase()}`}>{plan.status}</span>
        </div>
        <div className="plan-ticket-body">
          <h3>{plan.title}</h3>
          
          {hasItinerary ? (
            <div className="plan-ticket-dests">
              <span>⏱️</span>
              <strong>{plan.totalDays} Day{plan.totalDays !== 1 ? 's' : ''}</strong> | {plan.itinerary.map(stop => {
                let dName = stop.destination?.name;
                if (!dName) {
                  const destId = typeof stop.destination === 'object' ? stop.destination?._id : stop.destination;
                  const found = allDestinations.find(d => d._id === destId);
                  if (found) dName = found.name;
                }
                return `${stop.days} days in ${dName || plan.title.replace('Trip to ', '').trim()}`;
              }).join(" ➔ ")}
            </div>
          ) : (
            <div className="plan-ticket-dests">
              <span>📍</span>
              {plan.destinations && plan.destinations.length > 0 ? plan.destinations.map((d) => d.name || 'Unknown').join(", ") : plan.title.replace('Trip to ', '').trim()}
            </div>
          )}

          <div className="plan-ticket-meta">
            <div className="plan-ticket-meta-item">
              <span>Travel Month</span>
              <strong>{plan.startDate ? new Date(plan.startDate).toLocaleDateString(undefined, { month: 'short', year: 'numeric' }) : "TBD"}</strong>
            </div>
            <div className="plan-ticket-meta-item">
              <span>Budget</span>
              <strong>{plan.budget ? `₹${plan.budget.toLocaleString()}` : "TBD"}</strong>
            </div>
          </div>
          {plan.notes && (
            <div style={{ marginTop: '12px', fontSize: '12px', color: '#666', fontStyle: 'italic' }}>
              "{plan.notes}"
            </div>
          )}
        </div>
        <div className="plan-ticket-actions">
          <button className="plan-action-btn" onClick={() => setEditingPlan({...plan, itinerary: plan.itinerary || []})}>✏️ Edit</button>
          <button className="plan-action-btn" onClick={() => handleSharePlan(plan._id)}>🔗 Share</button>
          <button className="plan-action-btn delete" onClick={() => handleDeletePlan(plan._id)}>🗑️ Delete</button>
        </div>
      </div>
    );
  };

  return (
    <section className="trips-layout">
      <div className="trips-sidebar">
        <div className="trips-profile">
          <div className="trips-avatar">{user.name?.charAt(0).toUpperCase()}</div>
          <div className="trips-profile-info">
            <p>Welcome back,</p>
            <h3>{user.name}</h3>
          </div>
        </div>
        
        <div className="trip-stat-box">
          <div><strong>{savedCount}</strong><span>Saved destinations</span></div>
          <div><strong>{visitedCount}</strong><span>Completed Trips</span></div>
          <div><strong>{plannedCount}</strong><span>Planned escapes</span></div>
        </div>
        <Link to="/plan" className="orange-gradient-btn">
          + Plan a new trip
        </Link>
      </div>

      <div className="trips-main">
        <div className="trips-tabs">
          <button 
            className={`trip-tab ${activeTab === 'plans' ? 'active' : ''}`}
            onClick={() => setActiveTab('plans')}
          >
            Travel Itineraries ({activePlans.length})
          </button>
          <button 
            className={`trip-tab ${activeTab === 'bookmarks' ? 'active' : ''}`}
            onClick={() => setActiveTab('bookmarks')}
          >
            Saved Bookmarks ({bookmarks.length})
          </button>
          <button 
            className={`trip-tab ${activeTab === 'visited' ? 'active' : ''}`}
            onClick={() => setActiveTab('visited')}
          >
            Visited Places ({completedPlans.length})
          </button>
        </div>

        {loading ? (
          <div className="trips-grid">
            {[1,2,3].map((i) => <div key={i} className="trip-card skeleton-card"><div className="skeleton" style={{ height: 120 }} /></div>)}
          </div>
        ) : (
          <>
            {activeTab === 'bookmarks' && (
              bookmarks.length === 0 ? (
                <div className="empty-tab-state">
                  <div className="empty-tab-icon">🗺️</div>
                  <h3>No saved destinations yet</h3>
                  <p>Browse through our curated list of destinations and save your favorites to view them later.</p>
                  <Link to="/destinations" className="dark-btn">Explore destinations →</Link>
                </div>
              ) : (
                <div className="trips-grid">
                  {bookmarks.map((dest) => {
                    const slug = dest.slug || toSlug(dest.name);
                    const local = placeDetails[dest.name] || {};
                    return (
                      <Link key={dest._id} to={`/destinations/${slug}`} className="trip-card">
                        <div className="trip-card-img-wrap">
                          <img
                            src={dest.coverImage || local.coverImage || heroImages[dest.name] || heroImages.Goa}
                            alt={dest.name}
                            className="trip-card-img"
                          />
                        </div>
                        <div className="trip-body">
                          <h3>{dest.country || dest.name}</h3>
                          <p>{dest.region || local.region}</p>
                          <span className="status-pill saved">Saved</span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )
            )}

            {activeTab === 'visited' && (
              completedPlans.length === 0 ? (
                <div className="empty-tab-state">
                  <div className="empty-tab-icon">✅</div>
                  <h3>No visited places yet</h3>
                  <p>Complete a trip itinerary to move it here and start tracking your past adventures.</p>
                  <button className="dark-btn" onClick={() => setActiveTab('plans')}>View Itineraries</button>
                </div>
              ) : (
                <div className="trips-grid">
                  {completedPlans.map(renderPlanCard)}
                </div>
              )
            )}

            {activeTab === 'plans' && (
              activePlans.length === 0 ? (
                <div className="empty-tab-state">
                  <div className="empty-tab-icon">✈️</div>
                  <h3>No active itineraries</h3>
                  <p>Start planning your next escape! Use our AI planner to find the perfect match.</p>
                  <Link to="/plan" className="dark-btn">Start planning →</Link>
                </div>
              ) : (
                <div className="trips-grid">
                  {activePlans.map(renderPlanCard)}
                </div>
              )
            )}
          </>
        )}
      </div>

      {editingPlan && (
        <div className="modal-overlay" onClick={() => setEditingPlan(null)}>
          <div className="modal-content" style={{ maxHeight: '90vh', overflowY: 'auto', maxWidth: '850px' }} onClick={e => e.stopPropagation()}>
            <h2>Edit Itinerary</h2>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-field">
                <label>Trip Title</label>
                <input 
                  type="text" 
                  className="modal-input" 
                  value={editingPlan.title || ''} 
                  onChange={e => setEditingPlan({...editingPlan, title: e.target.value})}
                  required
                />
              </div>

              <div className="modal-field">
                <label>Trip Status</label>
                <select 
                  className="modal-input" 
                  value={editingPlan.status || 'Planning'} 
                  onChange={e => setEditingPlan({...editingPlan, status: e.target.value})}
                >
                  <option value="Planning">Planning</option>
                  <option value="Confirmed">Confirmed</option>
                  <option value="Completed">Completed</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>

              <div className="modal-field">
                <label>Target Travel Date/Month</label>
                <input 
                  type="date" 
                  className="modal-input" 
                  value={editingPlan.startDate && !isNaN(new Date(editingPlan.startDate).getTime()) ? new Date(editingPlan.startDate).toISOString().split('T')[0] : ''} 
                  onChange={e => setEditingPlan({...editingPlan, startDate: e.target.value})}
                />
              </div>
              <div className="modal-field">
                <label>Budget Goal (₹)</label>
                <input 
                  type="number" 
                  className="modal-input" 
                  value={editingPlan.budget || ''} 
                  onChange={e => setEditingPlan({...editingPlan, budget: Number(e.target.value)})}
                />
              </div>
              
              <div className="modal-field itinerary-builder">
                <label>Detailed Itinerary Breakdown</label>
                <p style={{ fontSize: '13px', color: '#666', marginBottom: '12px', marginTop: 0 }}>
                  Build your trip day by day. Total days will calculate automatically.
                </p>
                {editingPlan.itinerary?.map((stop, index) => {
                  const destVal = typeof stop.destination === 'object' && stop.destination !== null ? stop.destination._id : (stop.destination || "");
                  return (
                    <div key={index} className="itinerary-row">
                      <select 
                        className="modal-input"
                        value={destVal}
                        onChange={(e) => {
                          const newItin = [...editingPlan.itinerary];
                          newItin[index] = { ...newItin[index], destination: e.target.value };
                          setEditingPlan({ ...editingPlan, itinerary: newItin });
                        }}
                        required
                      >
                        <option value="" disabled>Select Location...</option>
                        {allDestinations.map(d => (
                          <option key={d._id} value={d._id}>{d.name}</option>
                        ))}
                      </select>
                      <input 
                        type="number" 
                        className="modal-input" 
                        min="1"
                        placeholder="Days"
                        value={stop.days || 1}
                        onChange={(e) => {
                          const newItin = [...editingPlan.itinerary];
                          newItin[index] = { ...newItin[index], days: Number(e.target.value) };
                          setEditingPlan({ ...editingPlan, itinerary: newItin });
                        }}
                        required
                      />
                      <span style={{ fontSize: '13px', color: '#888' }}>days</span>
                      <button type="button" title="Remove stop" onClick={() => {
                        const newItin = editingPlan.itinerary.filter((_, i) => i !== index);
                        setEditingPlan({ ...editingPlan, itinerary: newItin });
                      }}>×</button>
                    </div>
                  );
                })}
                <button type="button" className="add-stop-btn" onClick={() => {
                  setEditingPlan({
                    ...editingPlan,
                    itinerary: [...(editingPlan.itinerary || []), { destination: "", days: 1 }]
                  });
                }}>+ Add location stop</button>
              </div>

              <div className="modal-field">
                <label>Private Notes</label>
                <textarea 
                  className="modal-input" 
                  rows="2"
                  value={editingPlan.notes || ''} 
                  onChange={e => setEditingPlan({...editingPlan, notes: e.target.value})}
                ></textarea>
              </div>
              
              <div className="modal-actions">
                <button type="button" className="light-btn" onClick={() => setEditingPlan(null)}>Cancel</button>
                <button type="submit" className="dark-btn">Save Itinerary</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
