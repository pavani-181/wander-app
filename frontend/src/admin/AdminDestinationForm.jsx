import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../services/api";
import { useToast } from "../components/Toast";

const TAGS = ["beach","mountain","historical","temple","nature","city","spiritual","adventure","culture","romantic","budget","family"];

export default function AdminDestinationForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const isEdit = !!id;

  const [form, setForm] = useState({
    name: "", slug: "", emoji: "📍", region: "", country: "",
    tags: [], bestSeason: "", budgetRange: "", budgetMin: 0, budgetMax: 99999,
    summary: "", longDescription: "", attractions: [""], highlights: [""],
    coordinates: { lat: "", lon: "" },
    transportOptions: { flight: false, train: false, bus: false },
    nearestAirport: "", nearestRailway: "",
    coverImage: "", isPublished: true, isTrending: false, isFeatured: false,
  });
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [previewImg, setPreviewImg] = useState("");

  useEffect(() => {
    if (!isEdit) return;
    (async () => {
      try {
        const { data } = await api.get(`/admin/destinations`);
        const dest = data.destinations.find((d) => d._id === id);
        if (dest) { setForm({ ...form, ...dest }); setPreviewImg(dest.coverImage); }
      } catch { showToast("Failed to load destination", "error"); }
    })();
  }, [id]);

  function set(field, val) { setForm((f) => ({ ...f, [field]: val })); }
  function setNested(field, sub, val) { setForm((f) => ({ ...f, [field]: { ...f[field], [sub]: val } })); }

  function toggleTag(tag) {
    setForm((f) => ({
      ...f,
      tags: f.tags.includes(tag) ? f.tags.filter((t) => t !== tag) : [...f.tags, tag],
    }));
  }

  function updateList(field, idx, val) {
    setForm((f) => { const arr = [...f[field]]; arr[idx] = val; return { ...f, [field]: arr }; });
  }
  function addListItem(field) { setForm((f) => ({ ...f, [field]: [...f[field], ""] })); }
  function removeListItem(field, idx) { setForm((f) => ({ ...f, [field]: f[field].filter((_, i) => i !== idx) })); }


  async function handleImageUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingImage(true);
    const formData = new FormData();
    formData.append("image", file);

    try {
      const { data } = await api.post("/upload/destination", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      set("coverImage", data.url);
      setPreviewImg(data.url);
      showToast("Image uploaded!", "success");
    } catch (err) {
      showToast(err.response?.data?.message || "Image upload failed", "error");
    } finally {
      setUploadingImage(false);
    }
  }

  async function handleSubmit(published) {
    setSaving(true);
    const payload = { ...form, isPublished: published, slug: form.slug || form.name.toLowerCase().replace(/\s+/g, "-") };
    try {
      if (isEdit) await api.put(`/destinations/${id}`, payload);
      else await api.post("/destinations", payload);
      showToast(isEdit ? "Destination updated ✓" : "Destination created ✓", "success");
      navigate("/admin/destinations");
    } catch (err) { showToast(err.response?.data?.message || "Save failed", "error"); }
    finally { setSaving(false); }
  }

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <h1>{isEdit ? "Edit Destination" : "New Destination"}</h1>
      </div>

      <div className="admin-form">
        {/* Section 1 — Basic */}
        <div className="admin-form-section">
          <h3>Basic Info</h3>
          <div className="admin-form-grid">
            <div className="form-group"><label>Name</label><input value={form.name} onChange={(e) => { set("name", e.target.value); if (!isEdit) set("slug", e.target.value.toLowerCase().replace(/\s+/g, "-")); }} /></div>
            <div className="form-group"><label>Slug</label><input value={form.slug} onChange={(e) => set("slug", e.target.value)} /></div>
            <div className="form-group"><label>Emoji</label><input value={form.emoji} onChange={(e) => set("emoji", e.target.value)} /></div>
            <div className="form-group"><label>Region</label><input value={form.region} onChange={(e) => set("region", e.target.value)} /></div>
            <div className="form-group"><label>Country</label><input value={form.country} onChange={(e) => set("country", e.target.value)} /></div>
            <div className="form-group"><label>Best Season</label><input value={form.bestSeason} onChange={(e) => set("bestSeason", e.target.value)} /></div>
            <div className="form-group"><label>Budget Range</label><input value={form.budgetRange} onChange={(e) => set("budgetRange", e.target.value)} placeholder="₹1,000 - ₹5,000 / day" /></div>
            <div className="form-group"><label>Nearest Airport</label><input value={form.nearestAirport || ""} onChange={(e) => set("nearestAirport", e.target.value)} /></div>
            <div className="form-group"><label>Nearest Railway</label><input value={form.nearestRailway || ""} onChange={(e) => set("nearestRailway", e.target.value)} /></div>
          </div>
          <div className="form-group"><label>Tags</label>
            <div className="admin-tag-grid">
              {TAGS.map((tag) => (
                <button key={tag} type="button" className={`admin-tag-toggle ${form.tags.includes(tag) ? "active" : ""}`} onClick={() => toggleTag(tag)}>{tag}</button>
              ))}
            </div>
          </div>
        </div>

        {/* Section 2 — Content */}
        <div className="admin-form-section">
          <h3>Content</h3>
          <div className="form-group"><label>Summary (150 chars)</label><textarea rows={3} maxLength={150} value={form.summary} onChange={(e) => set("summary", e.target.value)} /></div>
          <div className="form-group"><label>Long Description</label><textarea rows={6} value={form.longDescription || ""} onChange={(e) => set("longDescription", e.target.value)} /></div>
          <div className="form-group"><label>Attractions</label>
            {form.attractions.map((a, i) => (
              <div key={i} className="admin-list-row">
                <input value={a} onChange={(e) => updateList("attractions", i, e.target.value)} />
                <button type="button" className="admin-delete-btn" onClick={() => removeListItem("attractions", i)}>✕</button>
              </div>
            ))}
            <button type="button" className="admin-add-btn" onClick={() => addListItem("attractions")}>+ Add</button>
          </div>
          <div className="form-group"><label>Highlights</label>
            {(form.highlights || []).map((h, i) => (
              <div key={i} className="admin-list-row">
                <input value={h} onChange={(e) => updateList("highlights", i, e.target.value)} />
                <button type="button" className="admin-delete-btn" onClick={() => removeListItem("highlights", i)}>✕</button>
              </div>
            ))}
            <button type="button" className="admin-add-btn" onClick={() => addListItem("highlights")}>+ Add</button>
          </div>
        </div>

        {/* Section 3 — Location */}
        <div className="admin-form-section">
          <h3>Location</h3>
          <div className="admin-form-grid">
            <div className="form-group"><label>Latitude</label><input type="number" step="any" value={form.coordinates?.lat || ""} onChange={(e) => setNested("coordinates", "lat", e.target.value)} /></div>
            <div className="form-group"><label>Longitude</label><input type="number" step="any" value={form.coordinates?.lon || ""} onChange={(e) => setNested("coordinates", "lon", e.target.value)} /></div>
          </div>
          {form.coordinates?.lat && form.coordinates?.lon && (
            <iframe title="preview-map" className="osm-map" style={{ marginTop: 12, borderRadius: 12, height: 200 }}
              src={`https://www.openstreetmap.org/export/embed.html?bbox=${form.coordinates.lon - 0.3},${form.coordinates.lat - 0.3},${form.coordinates.lon + 0.3},${form.coordinates.lat + 0.3}&layer=mapnik&marker=${form.coordinates.lat},${form.coordinates.lon}`}
            />
          )}
        </div>

        {/* Section 4 — Transport */}
        <div className="admin-form-section">
          <h3>Transport</h3>
          <div className="admin-checkbox-row">
            {["flight","train","bus"].map((t) => (
              <label key={t} className="admin-checkbox-label">
                <input type="checkbox" checked={form.transportOptions?.[t] || false} onChange={(e) => setNested("transportOptions", t, e.target.checked)} />
                {t.charAt(0).toUpperCase() + t.slice(1)} available
              </label>
            ))}
          </div>
        </div>

        {/* Section 5 — Images */}
        <div className="admin-form-section">
          <h3>Images</h3>
          <div className="form-group">
            <label>Upload Cover Image</label>
            <input type="file" accept="image/*" onChange={handleImageUpload} disabled={uploadingImage} />
            {uploadingImage && <span style={{ fontSize: 12, color: "#666" }}>Uploading...</span>}
          </div>
          <div className="form-group" style={{ marginTop: 12 }}>
            <label>Or manually enter Cover Image URL</label>
            <input value={form.coverImage || ""} onChange={(e) => { set("coverImage", e.target.value); setPreviewImg(e.target.value); }} placeholder={`/images/${form.slug || "slug"}.jpg`} />
          </div>
          {previewImg && <img src={previewImg} alt="preview" className="admin-img-preview" onError={(e) => e.target.style.display="none"} />}
        </div>

        {/* Section 6 — Settings */}
        <div className="admin-form-section">
          <h3>Settings</h3>
          <div className="admin-checkbox-row">
            {[["isPublished","Published"],["isTrending","Trending"],["isFeatured","Featured"]].map(([field, label]) => (
              <label key={field} className="admin-checkbox-label">
                <input type="checkbox" checked={form[field]} onChange={(e) => set(field, e.target.checked)} />
                {label}
              </label>
            ))}
          </div>
        </div>

        <div className="admin-form-actions">
          <button type="button" className="light-btn" onClick={() => handleSubmit(false)} disabled={saving}>Save Draft</button>
          <button type="button" className="admin-action-btn" onClick={() => handleSubmit(true)} disabled={saving}>
            {saving ? "Saving…" : "Save & Publish"}
          </button>
        </div>
      </div>
    </div>
  );
}
