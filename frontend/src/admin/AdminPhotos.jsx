import React, { useState, useEffect } from "react";
import api from "../services/api";
import { useToast } from "../components/Toast";

export default function AdminPhotos() {
  const { showToast } = useToast();
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [destFilter, setDestFilter] = useState("");
  const [userFilter, setUserFilter] = useState("");
  const [sortOrder, setSortOrder] = useState("newest");

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get("/admin/photos");
        setPhotos(data.photos);
      } catch {
        showToast("Failed to load photos", "error");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  async function deletePhoto(destinationId, photoId) {
    if (!confirm("Are you sure you want to delete this traveler photo?")) return;
    try {
      await api.delete(`/destinations/${destinationId}/photos/${photoId}`);
      setPhotos((prev) => prev.filter((p) => p._id !== photoId));
      showToast("Photo deleted successfully", "success");
    } catch {
      showToast("Failed to delete photo", "error");
    }
  }

  const filteredAndSortedPhotos = photos
    .filter((photo) => {
      const dQ = destFilter.toLowerCase();
      const uQ = userFilter.toLowerCase();
      const destName = photo.destinationName?.toLowerCase() || "";
      const userName = photo.user?.name?.toLowerCase() || "";
      return destName.includes(dQ) && userName.includes(uQ);
    })
    .sort((a, b) => {
      if (sortOrder === "newest") return new Date(b.createdAt) - new Date(a.createdAt);
      if (sortOrder === "oldest") return new Date(a.createdAt) - new Date(b.createdAt);
      return 0;
    });

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <h1>Traveler Photos</h1>
        <div style={{ display: "flex", gap: "12px" }}>
          <input 
            type="text" 
            placeholder="Filter Destination..." 
            value={destFilter}
            onChange={(e) => setDestFilter(e.target.value)}
            className="admin-filter-input" style={{ width: "160px" }}
          />
          <input 
            type="text" 
            placeholder="Filter User..." 
            value={userFilter}
            onChange={(e) => setUserFilter(e.target.value)}
            className="admin-filter-input" style={{ width: "160px" }}
          />
          <select 
            value={sortOrder} 
            onChange={(e) => setSortOrder(e.target.value)}
            className="admin-filter-input" style={{ width: "140px" }}
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
          </select>
        </div>
      </div>
      
      {loading ? (
        <div className="admin-loading">Loading photos…</div>
      ) : photos.length === 0 ? (
        <div style={{ textAlign: "center", padding: "40px", color: "rgba(255,255,255,0.5)" }}>
          No traveler photos found.
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: "20px" }}>
          {filteredAndSortedPhotos.map((photo) => (
            <div key={photo._id} style={{ borderRadius: "12px", overflow: "hidden", background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", display: "flex", flexDirection: "column" }}>
              <div style={{ height: "160px", width: "100%", position: "relative" }}>
                <img src={photo.url} alt="Traveler" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                <button 
                  onClick={() => deletePhoto(photo.destinationId, photo._id)}
                  style={{ position: "absolute", top: "8px", right: "8px", background: "rgba(220,38,38,0.9)", border: "none", color: "#fff", width: "28px", height: "28px", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", transition: "transform 0.2s" }}
                  onMouseOver={(e) => e.currentTarget.style.transform = "scale(1.1)"}
                  onMouseOut={(e) => e.currentTarget.style.transform = "scale(1)"}
                  title="Delete Photo"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                </button>
              </div>
              <div style={{ padding: "12px" }}>
                <div style={{ fontSize: "14px", fontWeight: "600", marginBottom: "4px", color: "rgba(255,255,255,0.9)" }}>{photo.destinationName}</div>
                <div style={{ fontSize: "12px", color: "rgba(255,255,255,0.5)", display: "flex", justifyContent: "space-between" }}>
                  <span>By: {photo.user?.name || "Unknown"}</span>
                  <span>{new Date(photo.createdAt).toLocaleDateString()}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
