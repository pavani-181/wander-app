import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import { useToast } from "../components/Toast";

export default function AdminDestinations() {
  const { showToast } = useToast();
  const [dests, setDests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [deleteId, setDeleteId] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get("/admin/destinations");
        setDests(data.destinations);
      } catch { showToast("Failed to load destinations", "error"); }
      finally { setLoading(false); }
    })();
  }, []);

  async function toggle(id, field) {
    try {
      const { data } = await api.put(`/admin/destinations/${id}/toggle-${field}`);
      setDests((prev) => prev.map((d) => d._id === id ? { ...d, ...data } : d));
    } catch { showToast("Action failed", "error"); }
  }

  async function handleDelete(id) {
    try {
      await api.delete(`/destinations/${id}`);
      setDests((prev) => prev.filter((d) => d._id !== id));
      showToast("Destination deleted", "success");
    } catch { showToast("Delete failed", "error"); }
    setDeleteId(null);
  }

  const filtered = dests.filter((d) =>
    !search || d.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <h1>Destinations</h1>
        <Link to="/admin/destinations/new" className="admin-action-btn">+ New Destination</Link>
      </div>

      <div className="admin-search-bar">
        <input placeholder="Search by name…" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      {loading ? <div className="admin-loading">Loading…</div> : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Destination</th>
                <th>Tags</th>
                <th>Avg Rating</th>
                <th>Views</th>
                <th>Featured</th>
                <th>Published</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((d) => (
                <tr key={d._id}>
                  <td>
                    <div className="admin-dest-name">
                      <img
                        src={d.coverImage || `/images/${d.slug}.jpg`}
                        alt={d.name}
                        className="admin-thumb"
                        onError={(e) => { e.target.style.display = "none"; }}
                      />
                      <span>{d.name}</span>
                    </div>
                  </td>
                  <td><div className="admin-tags">{(d.tags || []).slice(0, 3).map((t) => <span key={t} className={`tag ${t}`}>{t}</span>)}</div></td>
                  <td>{d.averageRating?.toFixed(1) || "—"} ⭐</td>
                  <td>{d.viewCount || 0}</td>
                  <td>
                    <button className={`admin-toggle ${d.isFeatured ? "on" : ""}`} onClick={() => toggle(d._id, "featured")}>
                      {d.isFeatured ? "★" : "☆"}
                    </button>
                  </td>
                  <td>
                    <button className={`admin-toggle ${d.isPublished ? "on" : ""}`} onClick={() => toggle(d._id, "publish")}>
                      {d.isPublished ? "👁" : "🚫"}
                    </button>
                  </td>
                  <td>
                    <div className="admin-row-actions">
                      <Link to={`/admin/destinations/${d._id}/edit`} className="admin-edit-btn">Edit</Link>
                      <button className="admin-delete-btn" onClick={() => setDeleteId(d._id)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Confirm delete modal */}
      {deleteId && (
        <div className="admin-modal-overlay">
          <div className="admin-modal">
            <h3>Delete destination?</h3>
            <p>This action cannot be undone.</p>
            <div className="admin-modal-actions">
              <button className="admin-action-btn" onClick={() => setDeleteId(null)}>Cancel</button>
              <button className="admin-delete-btn" onClick={() => handleDelete(deleteId)}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
