import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import { useToast } from "../components/Toast";

export default function AdminBlogs() {
  const { showToast } = useToast();
  const [blogs, setBlogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get("/blogs?limit=100");
        setBlogs(data.blogs);
      } catch { showToast("Failed to load blogs", "error"); }
      finally { setLoading(false); }
    })();
  }, []);

  async function handleDelete(id) {
    try {
      await api.delete(`/blogs/${id}`);
      setBlogs((prev) => prev.filter((b) => b._id !== id));
      showToast("Blog deleted", "success");
    } catch { showToast("Delete failed", "error"); }
    setDeleteId(null);
  }

  async function togglePublish(id, current) {
    try {
      await api.put(`/blogs/${id}`, { isPublished: !current });
      setBlogs((prev) => prev.map((b) => b._id === id ? { ...b, isPublished: !current } : b));
    } catch { showToast("Action failed", "error"); }
  }

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <h1>Blogs</h1>
        <Link to="/admin/blogs/new" className="admin-action-btn">✍ New Blog</Link>
      </div>
      {loading ? <div className="admin-loading">Loading…</div> : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr><th>Title</th><th>Category</th><th>Views</th><th>Published</th><th>Date</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {blogs.map((b) => (
                <tr key={b._id}>
                  <td>{b.title}</td>
                  <td><span className="blog-tag">{b.category}</span></td>
                  <td>{b.views || 0}</td>
                  <td>
                    <button className={`admin-toggle ${b.isPublished ? "on" : ""}`} onClick={() => togglePublish(b._id, b.isPublished)}>
                      {b.isPublished ? "👁 Pub" : "🚫 Draft"}
                    </button>
                  </td>
                  <td>{new Date(b.publishedAt || b.createdAt).toLocaleDateString()}</td>
                  <td>
                    <div className="admin-row-actions">
                      <Link to={`/admin/blogs/${b._id}/edit`} className="admin-edit-btn">Edit</Link>
                      <button className="admin-delete-btn" onClick={() => setDeleteId(b._id)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {deleteId && (
        <div className="admin-modal-overlay">
          <div className="admin-modal">
            <h3>Delete blog?</h3>
            <p>This will also delete all comments.</p>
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
