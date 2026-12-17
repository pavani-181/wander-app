import React, { useState, useEffect } from "react";
import api from "../services/api";
import { useToast } from "../components/Toast";

export default function AdminReviews() {
  const { showToast } = useToast();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedReview, setExpandedReview] = useState(null);
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortOrder, setSortOrder] = useState("newest");
  const [destFilter, setDestFilter] = useState("");
  const [userFilter, setUserFilter] = useState("");
  const [ratingFilter, setRatingFilter] = useState("all");

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      (async () => {
        setLoading(true);
        try { 
          const { data } = await api.get(`/admin/reviews?status=${statusFilter}&sort=${sortOrder}&destination=${destFilter}&user=${userFilter}&rating=${ratingFilter}`); 
          setReviews(data.reviews); 
        }
        catch { showToast("Failed to load reviews", "error"); }
        finally { setLoading(false); }
      })();
    }, 500);
    return () => clearTimeout(delayDebounceFn);
  }, [statusFilter, sortOrder, destFilter, userFilter, ratingFilter]);

  async function toggleApprove(id, current) {
    try {
      await api.put(`/admin/reviews/${id}/approve`);
      setReviews((prev) => prev.map((r) => r._id === id ? { ...r, isApproved: !current } : r));
    } catch { showToast("Action failed", "error"); }
  }

  async function deleteReview(id) {
    if (!confirm("Delete review?")) return;
    try { await api.delete(`/reviews/${id}`); setReviews((prev) => prev.filter((r) => r._id !== id)); showToast("Deleted", "success"); }
    catch { showToast("Delete failed", "error"); }
  }

  async function deleteReply(reviewId, replyId) {
    if (!confirm("Delete this reply?")) return;
    try {
      await api.delete(`/admin/reviews/${reviewId}/replies/${replyId}`);
      setReviews((prev) => prev.map((r) => r._id === reviewId ? { ...r, replies: r.replies.filter(rep => rep._id !== replyId) } : r));
      showToast("Reply deleted", "success");
    } catch {
      showToast("Failed to delete reply", "error");
    }
  }

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <h1>Reviews</h1>
      </div>
      {loading ? <div className="admin-loading">Loading…</div> : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr><th>Destination</th><th>User</th><th>Rating</th><th>Comment</th><th>Date</th><th>Approved</th><th>Actions</th></tr>
              <tr style={{ background: "rgba(255,255,255,0.03)", borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
                <th style={{ padding: "8px 16px" }}>
                  <input type="text" placeholder="Filter dest..." value={destFilter} onChange={(e) => setDestFilter(e.target.value)} className="admin-filter-input" style={{ minWidth: "120px" }} />
                </th>
                <th style={{ padding: "8px 16px" }}>
                  <input type="text" placeholder="Filter user..." value={userFilter} onChange={(e) => setUserFilter(e.target.value)} className="admin-filter-input" style={{ minWidth: "100px" }} />
                </th>
                <th style={{ padding: "8px 16px" }}>
                  <select value={ratingFilter} onChange={(e) => setRatingFilter(e.target.value)} className="admin-filter-input" style={{ minWidth: "80px" }}>
                    <option value="all">All</option>
                    <option value="5">5 Stars</option>
                    <option value="4">4 Stars</option>
                    <option value="3">3 Stars</option>
                    <option value="2">2 Stars</option>
                    <option value="1">1 Star</option>
                  </select>
                </th>
                <th></th>
                <th style={{ padding: "8px 16px" }}>
                  <select 
                    value={sortOrder} 
                    onChange={(e) => setSortOrder(e.target.value)}
                    className="admin-filter-input"
                  >
                    <option value="newest">Newest</option>
                    <option value="oldest">Oldest</option>
                    <option value="rating_desc">Top Rated</option>
                    <option value="rating_asc">Low Rated</option>
                  </select>
                </th>
                <th style={{ padding: "8px 16px" }}>
                  <select 
                    value={statusFilter} 
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="admin-filter-input"
                  >
                    <option value="all">All</option>
                    <option value="approved">Approved</option>
                    <option value="pending">Pending</option>
                  </select>
                </th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {reviews.map((r) => (
                <React.Fragment key={r._id}>
                  <tr>
                    <td>{r.destination?.name || "—"}</td>
                    <td>{r.user?.name || "—"}</td>
                    <td>{"★".repeat(r.rating)}</td>
                    <td>
                      <span className="admin-truncate">{r.comment?.slice(0, 60)}…</span>
                      {r.replies?.length > 0 && (
                        <button 
                          onClick={() => setExpandedReview(expandedReview === r._id ? null : r._id)}
                          style={{ marginLeft: "8px", fontSize: "11px", padding: "2px 6px", background: "rgba(255,255,255,0.1)", color: "#fff", border: "none", borderRadius: "4px", cursor: "pointer" }}
                        >
                          {expandedReview === r._id ? "Hide Replies" : `${r.replies.length} Replies`}
                        </button>
                      )}
                    </td>
                    <td>{new Date(r.createdAt).toLocaleDateString()}</td>
                    <td>
                      <button className={`admin-toggle ${r.isApproved ? "on" : ""}`} onClick={() => toggleApprove(r._id, r.isApproved)}>
                        {r.isApproved ? "✅" : "🚫"}
                      </button>
                    </td>
                    <td><button className="admin-delete-btn" onClick={() => deleteReview(r._id)}>Delete</button></td>
                  </tr>
                  {expandedReview === r._id && r.replies?.length > 0 && (
                    <tr style={{ background: "rgba(0,0,0,0.2)" }}>
                      <td colSpan="7" style={{ padding: "16px 32px" }}>
                        <h4 style={{ margin: "0 0 12px 0", fontSize: "13px", color: "rgba(255,255,255,0.6)", textTransform: "uppercase", letterSpacing: "0.5px" }}>Nested Replies</h4>
                        <table className="admin-table" style={{ width: "100%", background: "transparent", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "8px", overflow: "hidden" }}>
                          <thead style={{ background: "rgba(255,255,255,0.05)" }}><tr><th>User</th><th>Reply</th><th>Date</th><th>Actions</th></tr></thead>
                          <tbody>
                            {r.replies.map(reply => (
                              <tr key={reply._id}>
                                <td>{reply.user?.name || "Unknown"}</td>
                                <td>{reply.text}</td>
                                <td>{new Date(reply.createdAt).toLocaleDateString()}</td>
                                <td><button className="admin-delete-btn" onClick={() => deleteReply(r._id, reply._id)}>Delete Reply</button></td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
