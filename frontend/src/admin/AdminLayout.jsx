import { Outlet, Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useEffect } from "react";

const sidebarLinks = [
  { to: "/admin", label: "📊 Dashboard", end: true },
  { divider: true },
  { to: "/admin/destinations", label: "📍 Destinations" },
  { to: "/admin/blogs", label: "📝 Blogs" },
  { divider: true },
  { to: "/admin/users", label: "👥 Users" },
  { to: "/admin/reviews", label: "⭐ Reviews" },
  { to: "/admin/comments", label: "💬 Comments" },
  { to: "/admin/photos", label: "📸 Photos" },
  { divider: true },
  { to: "/admin/analytics", label: "📈 Analytics" },
];

export default function AdminLayout() {
  const { user, isLoading, logout } = useAuth();
  const navigate = useNavigate();

  if (isLoading || !user) return null;

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Link to="/" className="admin-logo">Wand<em>er</em></Link>
        <nav className="admin-nav">
          {sidebarLinks.map((item, i) =>
            item.divider ? (
              <hr key={i} className="admin-divider" />
            ) : (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `admin-nav-link ${isActive ? "active" : ""}`
                }
              >
                {item.label}
              </NavLink>
            )
          )}
        </nav>
        <button className="admin-logout-btn" onClick={async () => { await logout(); navigate("/"); }}>
          🚪 Log out
        </button>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <div className="admin-topbar-left">
            <span className="admin-breadcrumb">Admin Panel</span>
          </div>
          <div className="admin-topbar-right">
            <span className="admin-user-badge">{user.name} · Admin</span>
          </div>
        </header>
        <div className="admin-content">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
