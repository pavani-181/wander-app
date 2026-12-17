import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../components/Toast";
import StarRating from "../components/StarRating";
import api from "../services/api";

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const fileInputRef = useRef(null);

  const [profile, setProfile] = useState({ name: user?.name || "", bio: user?.bio || "" });
  const [pwForm, setPwForm] = useState({ currentPassword: "", newPassword: "", confirmNew: "" });
  const [pwErrors, setPwErrors] = useState({});
  const [reviews, setReviews] = useState([]);
  const [stats, setStats] = useState({ bookmarks: 0, plans: 0, reviews: 0 });
  const [saving, setSaving] = useState(false);
  const [savingPw, setSavingPw] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        const [bkRes, plRes, rvRes] = await Promise.all([
          api.get("/users/bookmarks"),
          api.get("/users/plans"),
          api.get("/users/reviews"),
        ]);
        setStats({
          bookmarks: bkRes.data.bookmarks?.length || 0,
          plans: plRes.data.plans?.length || 0,
          reviews: rvRes.data.reviews?.length || 0,
        });
        setReviews(rvRes.data.reviews?.slice(0, 5) || []);
      } catch {}
    })();
  }, [user]);

  async function handleSaveProfile(e) {
    e.preventDefault();
    if (profile.name.length < 2) { showToast("Name must be at least 2 characters", "error"); return; }
    setSaving(true);
    try {
      await api.put("/users/profile", profile);
      await refreshUser();
      showToast("Profile updated ✓", "success");
    } catch (err) {
      showToast(err.response?.data?.message || "Update failed", "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleAvatarChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const formData = new FormData();
      formData.append("avatar", file);
      await api.post("/upload/avatar", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      await refreshUser();
      showToast("Avatar updated ✓", "success");
    } catch (err) {
      showToast(err.response?.data?.message || "Upload failed", "error");
    } finally {
      setUploadingAvatar(false);
      // Clear input so the same file can be re-selected if needed
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleChangePw(e) {
    e.preventDefault();
    const errs = {};
    if (!pwForm.currentPassword) errs.currentPassword = "Required";
    if (pwForm.newPassword.length < 8) errs.newPassword = "At least 8 characters required";
    if (pwForm.newPassword !== pwForm.confirmNew) errs.confirmNew = "Passwords do not match";
    if (Object.keys(errs).length) { setPwErrors(errs); return; }
    setSavingPw(true);
    try {
      await api.put("/users/change-password", {
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      });
      setPwForm({ currentPassword: "", newPassword: "", confirmNew: "" });
      showToast("Password changed ✓", "success");
    } catch (err) {
      showToast(err.response?.data?.message || "Password change failed", "error");
    } finally {
      setSavingPw(false);
    }
  }

  if (!user) {
    return (
      <div className="profile-page" style={{ textAlign: "center", padding: "80px 24px" }}>
        <h2>Sign in to view your profile</h2>
        <Link to="/login" className="cta primary" style={{ display: "inline-block", marginTop: 16 }}>Log in</Link>
      </div>
    );
  }

  const initials = user.name.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2);

  return (
    <div className="profile-page">
      <div className="profile-dashboard">
        {/* Header section */}
        <div className="profile-header-card">
          <div className="profile-avatar-section">
            <button
              className="profile-avatar-btn"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadingAvatar}
              title="Click to change avatar"
            >
              {user.avatar
                ? <img src={user.avatar} alt={user.name} className="profile-avatar-img" />
                : <div className="profile-avatar-placeholder">{initials}</div>
              }
              <span className="profile-avatar-overlay">
                {uploadingAvatar ? "⏳ Uploading…" : "📷 Change"}
              </span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              style={{ display: "none" }}
              onChange={handleAvatarChange}
            />
            <div className="profile-header-info">
              <div className="profile-name-role">
                <h1>{user.name}</h1>
                <span className={`role-badge role-${user.role}`}>{user.role}</span>
              </div>
              <p className="profile-email">{user.email}</p>
            </div>
          </div>
          <div className="profile-stats-row">
            <div className="profile-stat-box"><strong>{stats.bookmarks}</strong><span>Bookmarks</span></div>
            <div className="profile-stat-box"><strong>{stats.plans}</strong><span>Plans</span></div>
            <div className="profile-stat-box"><strong>{stats.reviews}</strong><span>Reviews</span></div>
          </div>
        </div>

        <div className="profile-content-grid">
          <div className="profile-col-left">
            {/* Edit profile */}
            <div className="profile-card">
              <h3>Edit Profile</h3>
              <form onSubmit={handleSaveProfile} className="profile-form">
                <div className="form-group">
                  <label>Name</label>
                  <input type="text" className="premium-input" value={profile.name} onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label>Bio</label>
                  <textarea rows={3} className="premium-input" placeholder="Tell the world about your travel style…" value={profile.bio} onChange={(e) => setProfile((p) => ({ ...p, bio: e.target.value }))} />
                </div>
                <button type="submit" className="premium-submit-btn" disabled={saving}>{saving ? "Saving…" : "Save Changes"}</button>
              </form>
            </div>

            {/* Change password */}
            <div className="profile-card">
              <h3>Security</h3>
              <form onSubmit={handleChangePw} className="profile-form">
                {["currentPassword","newPassword","confirmNew"].map((field) => (
                  <div className="form-group" key={field}>
                    <label>{{ currentPassword: "Current password", newPassword: "New password", confirmNew: "Confirm new password" }[field]}</label>
                    <input type="password" value={pwForm[field]} className={`premium-input ${pwErrors[field] ? "field-invalid" : ""}`} onChange={(e) => { setPwForm((f) => ({ ...f, [field]: e.target.value })); setPwErrors((err) => ({ ...err, [field]: "" })); }} />
                    {pwErrors[field] && <p className="field-error">{pwErrors[field]}</p>}
                  </div>
                ))}
                <button type="submit" className="premium-submit-btn" disabled={savingPw}>{savingPw ? "Changing…" : "Change Password"}</button>
              </form>
            </div>
          </div>

          <div className="profile-col-right">
            {/* My reviews */}
            <div className="profile-card">
              <h3>Recent Reviews</h3>
              {reviews.length > 0 ? (
                <div className="profile-reviews-list">
                  {reviews.map((r) => (
                    <Link key={r._id} to={`/destinations/${r.destination?.slug || ""}`} className="profile-review-item">
                      <div className="profile-review-header">
                        <strong>{r.destination?.name || "Destination"}</strong>
                        <StarRating value={r.rating} readOnly size="sm" />
                      </div>
                      <p className="profile-review-text">{r.comment.length > 120 ? `${r.comment.slice(0, 120)}…` : r.comment}</p>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="profile-empty-text">You haven't written any reviews yet.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
