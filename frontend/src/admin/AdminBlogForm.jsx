import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../services/api";
import { useToast } from "../components/Toast";

export default function AdminBlogForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const isEdit = !!id;
  const [form, setForm] = useState({ title:"", slug:"", excerpt:"", category:"General", tags:"", content:"", coverImage:"", isPublished:true });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isEdit) return;
    api.get(`/blogs/admin/${id}`).then(({ data }) => {
      const b = data.blog;
      setForm({ ...b, tags: (b.tags || []).join(", ") });
    }).catch(() => showToast("Failed to load", "error"));
  }, [id]);

  function set(field, val) { setForm((f) => ({ ...f, [field]: val })); }

  async function handleSubmit(published) {
    setSaving(true);
    const payload = { ...form, isPublished: published, tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean), slug: form.slug || form.title.toLowerCase().replace(/\s+/g, "-") };
    try {
      if (isEdit) await api.put(`/blogs/${id}`, payload);
      else await api.post("/blogs", payload);
      showToast("Saved ✓", "success");
      navigate("/admin/blogs");
    } catch (err) { showToast(err.response?.data?.message || "Save failed", "error"); }
    finally { setSaving(false); }
  }

  return (
    <div className="admin-page">
      <div className="admin-page-header"><h1>{isEdit ? "Edit Blog" : "New Blog"}</h1></div>
      <div className="admin-form">
        <div className="admin-form-grid">
          <div className="form-group"><label>Title</label><input value={form.title} onChange={(e) => { set("title", e.target.value); if (!isEdit) set("slug", e.target.value.toLowerCase().replace(/\s+/g, "-")); }} /></div>
          <div className="form-group"><label>Slug</label><input value={form.slug} onChange={(e) => set("slug", e.target.value)} /></div>
          <div className="form-group"><label>Category</label><select value={form.category} onChange={(e) => set("category", e.target.value)}>{["General","Beach","Mountain","Historical","Nature","City","Planning","Budget"].map((c) => <option key={c}>{c}</option>)}</select></div>
          <div className="form-group"><label>Tags (comma separated)</label><input value={form.tags} onChange={(e) => set("tags", e.target.value)} /></div>
          <div className="form-group full"><label>Cover Image URL</label><input value={form.coverImage} onChange={(e) => set("coverImage", e.target.value)} /></div>
          <div className="form-group full"><label>Excerpt</label><textarea rows={2} value={form.excerpt} onChange={(e) => set("excerpt", e.target.value)} /></div>
        </div>
        <div className="form-group">
          <label>Content (Markdown)</label>
          <textarea rows={18} value={form.content} onChange={(e) => set("content", e.target.value)} placeholder="Write in Markdown…" style={{ fontFamily:"monospace", fontSize:13 }} />
        </div>
        <div className="admin-form-actions">
          <button type="button" className="light-btn" onClick={() => handleSubmit(false)} disabled={saving}>Save Draft</button>
          <button type="button" className="admin-action-btn" onClick={() => handleSubmit(true)} disabled={saving}>{saving ? "Saving…" : "Save & Publish"}</button>
        </div>
      </div>
    </div>
  );
}
