import { useState, useEffect } from "react";
import api from "../services/api";
import { useToast } from "../components/Toast";

export default function AdminUsers() {
  const { showToast } = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState("all");

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get("/admin/users?limit=100");
        setUsers(data.users);
      } catch { showToast("Failed to load users", "error"); }
      finally { setLoading(false); }
    })();
  }, []);

  async function updateUser(id, payload) {
    try {
      const { data } = await api.put(`/admin/users/${id}`, payload);
      setUsers((prev) => prev.map((u) => u._id === id ? { ...u, ...data.user } : u));
      showToast("Updated ✓", "success");
    } catch { showToast("Update failed", "error"); }
  }

  async function deleteUser(id) {
    if (!confirm("Delete this user?")) return;
    try {
      await api.delete(`/admin/users/${id}`);
      setUsers((prev) => prev.filter((u) => u._id !== id));
      showToast("Deleted", "success");
    } catch { showToast("Delete failed", "error"); }
  }

  const filtered = users.filter((u) => {
    if (tab === "admins") return u.role === "admin";
    if (tab === "banned") return u.isBanned;
    if (tab === "unverified") return !u.isVerified;
    return true;
  }).filter((u) => !search || u.name?.toLowerCase().includes(search.toLowerCase()) || u.email?.toLowerCase().includes(search.toLowerCase()));

  const initials = (name) => (name || "U").split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2);

  return (
    <div className="admin-page">
      <div className="admin-page-header"><h1>Users</h1></div>
      <div className="admin-filter-tabs">
        {["all","admins","unverified","banned"].map((t) => (
          <button key={t} className={`admin-tab ${tab === t ? "active" : ""}`} onClick={() => setTab(t)}>{t.charAt(0).toUpperCase() + t.slice(1)}</button>
        ))}
      </div>
      <div className="admin-search-bar">
        <input placeholder="Search by name or email…" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      {loading ? <div className="admin-loading">Loading…</div> : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>User</th><th>Email</th><th>Role</th><th>Verified</th><th>Created</th><th>Actions</th></tr></thead>
            <tbody>
              {filtered.map((u) => (
                <tr key={u._id}>
                  <td>
                    <div className="admin-user-cell">
                      {u.avatar ? <img src={u.avatar} alt={u.name} className="admin-thumb" /> : <div className="admin-thumb-fallback">{initials(u.name)}</div>}
                      <span>{u.name}</span>
                    </div>
                  </td>
                  <td>{u.email}</td>
                  <td>
                    <select value={u.role} onChange={(e) => updateUser(u._id, { role: e.target.value, isBanned: u.isBanned })}>
                      <option value="user">user</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                  <td>{u.isVerified ? "✅" : "❌"}</td>
                  <td>{new Date(u.createdAt).toLocaleDateString()}</td>
                  <td>
                    <div className="admin-row-actions">
                      <button className={`admin-toggle ${u.isBanned ? "on" : ""}`} onClick={() => updateUser(u._id, { role: u.role, isBanned: !u.isBanned })}>
                        {u.isBanned ? "Unban" : "Ban"}
                      </button>
                      <button className="admin-delete-btn" onClick={() => deleteUser(u._id)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
