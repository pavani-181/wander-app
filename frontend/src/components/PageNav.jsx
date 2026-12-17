import { useNavigate, NavLink, Link } from "react-router-dom";
import { useState, useRef, useEffect } from "react";
import { useAuth } from "../context/AuthContext";

const navPages = [
  { path: "/", label: "Home" },
  { path: "/plan", label: "Plan" },
  { path: "/destinations", label: "Explore" },
  { path: "/blogs", label: "Blogs" },
  { path: "/trips", label: "My Trips" },
];

export default function PageNav() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [dropOpen, setDropOpen] = useState(false);
  const dropRef = useRef(null);

  const initials = user?.name
    ? user.name.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2)
    : "?";

  // Close dropdown on outside click
  useEffect(() => {
    function handleClick(e) {
      if (dropRef.current && !dropRef.current.contains(e.target)) {
        setDropOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  async function handleLogout() {
    setDropOpen(false);
    await logout();
    navigate("/");
  }

  return (
    <nav className="app-nav">
      <Link to="/" className="nav-logo">
        Wand<em>er</em>
      </Link>

      <ul className="nav-links">
        {navPages.map(({ path, label }) => (
          <li key={path}>
            <NavLink
              to={path}
              end={path === "/"}
              className={({ isActive }) =>
                `nav-link-button${isActive ? " active" : ""}`
              }
            >
              {label}
            </NavLink>
          </li>
        ))}
        {user?.role === "admin" && (
          <li>
            <NavLink
              to="/admin"
              className={({ isActive }) =>
                `nav-link-button${isActive ? " active" : ""}`
              }
            >
              Admin ⚡
            </NavLink>
          </li>
        )}
      </ul>

      <div className="nav-right">
        {user ? (
          <div className="nav-profile-wrap" ref={dropRef}>
            <button
              className="nav-avatar-btn"
              onClick={() => setDropOpen((o) => !o)}
              aria-label="Profile menu"
            >
              {user.avatar ? (
                <img src={user.avatar} alt={user.name} className="nav-avatar" />
              ) : (
                <div className="nav-avatar">{initials}</div>
              )}
              <span className="nav-username">{user.name.split(" ")[0]}</span>
              <span className="nav-caret">{dropOpen ? "▲" : "▾"}</span>
            </button>

            {dropOpen && (
              <div className="nav-dropdown">
                <Link to="/profile" className="nav-drop-item" onClick={() => setDropOpen(false)}>
                  👤 View Profile
                </Link>
                <Link to="/trips" className="nav-drop-item" onClick={() => setDropOpen(false)}>
                  🗺️ My Trips
                </Link>
                {user.role === "admin" && (
                  <Link to="/admin" className="nav-drop-item" onClick={() => setDropOpen(false)}>
                    ⚡ Admin Panel
                  </Link>
                )}
                <hr className="nav-drop-divider" />
                <button className="nav-drop-item nav-drop-logout" onClick={handleLogout}>
                  🚪 Log out
                </button>
              </div>
            )}
          </div>
        ) : (
          <>
            <Link to="/login" className="nav-btn ghost">Log in</Link>
            <Link to="/signup" className="nav-btn filled">Sign up</Link>
          </>
        )}
      </div>
    </nav>
  );
}
