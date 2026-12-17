import React, { useState, useEffect } from "react";
import api from "../services/api";
import { useToast } from "../components/Toast";

export default function AdminComments() {
  const { showToast } = useToast();
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);

  const [statusFilter, setStatusFilter] = useState("all");
  const [sortOrder, setSortOrder] = useState("newest");
  const [blogFilter, setBlogFilter] = useState("");
  const [userFilter, setUserFilter] = useState("");
  const [expandedComment, setExpandedComment] = useState(null);

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      (async () => {
        setLoading(true);
        try { 
          const { data } = await api.get(`/admin/comments?status=${statusFilter}&sort=${sortOrder}&blog=${blogFilter}&user=${userFilter}`); 
          setComments(data.comments); 
        }
        catch { showToast("Failed to load comments", "error"); }
        finally { setLoading(false); }
      })();
    }, 500);
    return () => clearTimeout(delayDebounceFn);
  }, [statusFilter, sortOrder, blogFilter, userFilter]);

  async function toggleApprove(id, current) {
    try {
      await api.put(`/admin/comments/${id}/approve`);
      setComments((prev) => prev.map((c) => c._id === id ? { ...c, isApproved: !current } : c));
    } catch { showToast("Action failed", "error"); }
  }

  async function deleteComment(id) {
    if (!confirm("Delete comment?")) return;
    try { await api.delete(`/blogs/comments/${id}`); setComments((prev) => prev.filter((c) => c._id !== id)); showToast("Deleted", "success"); }
    catch { showToast("Delete failed", "error"); }
  }

  async function deleteReply(commentId, replyId) {
    if (!confirm("Delete this reply?")) return;
    try {
      await api.delete(`/blogs/comments/${commentId}/reply/${replyId}`);
      setComments((prev) => prev.map((c) => {
        if (c._id === commentId) {
          return { ...c, replies: c.replies.filter((r) => r._id !== replyId) };
        }
        return c;
      }));
      showToast("Reply deleted", "success");
    } catch {
      showToast("Failed to delete reply", "error");
    }
  }

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <h1>Comments</h1>
      </div>
      {loading ? <div className="admin-loading">Loading…</div> : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr><th>Blog</th><th>User</th><th>Comment</th><th>Date</th><th>Approved</th><th>Actions</th></tr>
              <tr style={{ background: "rgba(255,255,255,0.03)", borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
                <th style={{ padding: "8px 16px" }}>
                  <input type="text" placeholder="Filter blog..." value={blogFilter} onChange={(e) => setBlogFilter(e.target.value)} className="admin-filter-input" style={{ minWidth: "120px" }} />
                </th>
                <th style={{ padding: "8px 16px" }}>
                  <input type="text" placeholder="Filter user..." value={userFilter} onChange={(e) => setUserFilter(e.target.value)} className="admin-filter-input" style={{ minWidth: "100px" }} />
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
              {comments.map((c) => (
                <React.Fragment key={c._id}>
                  <tr>
                    <td>{c.blog?.title || "—"}</td>
                    <td>{c.user?.name || "—"}</td>
                    <td>
                      <span className="admin-truncate">{c.text?.slice(0, 60)}…</span>
                      {c.replies?.length > 0 && (
                        <button 
                          onClick={() => setExpandedComment(expandedComment === c._id ? null : c._id)}
                          style={{ marginLeft: "8px", fontSize: "11px", padding: "2px 6px", background: "rgba(255,255,255,0.1)", color: "#fff", border: "none", borderRadius: "4px", cursor: "pointer" }}
                        >
                          {expandedComment === c._id ? "Hide Replies" : `${c.replies.length} Replies`}
                        </button>
                      )}
                    </td>
                    <td>{new Date(c.createdAt).toLocaleDateString()}</td>
                    <td>
                      <button className={`admin-toggle ${c.isApproved ? "on" : ""}`} onClick={() => toggleApprove(c._id, c.isApproved)}>
                        {c.isApproved ? "✅" : "🚫"}
                      </button>
                    </td>
                    <td><button className="admin-delete-btn" onClick={() => deleteComment(c._id)}>Delete</button></td>
                  </tr>
                  {expandedComment === c._id && c.replies?.length > 0 && (
                    <tr style={{ background: "rgba(0,0,0,0.2)" }}>
                      <td colSpan="6" style={{ padding: "16px 32px" }}>
                        <h4 style={{ margin: "0 0 12px 0", fontSize: "13px", color: "rgba(255,255,255,0.6)", textTransform: "uppercase", letterSpacing: "0.5px" }}>Nested Replies</h4>
                        <table className="admin-table" style={{ width: "100%", background: "transparent", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "8px", overflow: "hidden" }}>
                          <thead style={{ background: "rgba(255,255,255,0.05)" }}><tr><th>User</th><th>Reply</th><th>Date</th><th>Actions</th></tr></thead>
                          <tbody>
                            {c.replies.map((reply) => (
                              <tr key={reply._id}>
                                <td>{reply.user?.name || "User"}</td>
                                <td>{reply.text}</td>
                                <td>{new Date(reply.createdAt).toLocaleDateString()}</td>
                                <td><button className="admin-delete-btn" onClick={() => deleteReply(c._id, reply._id)}>Delete</button></td>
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
