import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from "recharts";

const COLORS = ["#c2410c","#ea580c","#f97316","#fb923c","#fdba74","#fed7aa","#1d4ed8","#2563eb"];

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [sRes, aRes] = await Promise.all([
          api.get("/admin/stats"),
          api.get("/admin/analytics"),
        ]);
        setStats(sRes.data);
        setAnalytics(aRes.data);
      } catch {
        setStats(null);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <div className="admin-loading">Loading dashboard…</div>;

  const statCards = [
    { label: "Total Destinations", value: stats?.destinations ?? "—", icon: "📍", extra: null },
    { label: "Total Users", value: stats?.users ?? "—", icon: "👥", extra: stats?.newUsers ? `↑ ${stats.newUsers} this week` : null },
    { label: "Total Reviews", value: stats?.reviews ?? "—", icon: "⭐", extra: stats?.newReviews ? `↑ ${stats.newReviews} this week` : null },
    { label: "Total Blogs", value: stats?.blogs ?? "—", icon: "📝", extra: null },
  ];

  // Tag distribution for pie (mock from topDestinations)
  const tagData = analytics?.topDestinations?.reduce((acc, d) => {
    acc.push({ name: d.name, value: d.viewCount || 1 });
    return acc;
  }, []).slice(0, 8) || [];

  return (
    <div className="admin-dashboard">
      <div className="admin-page-header">
        <h1>Dashboard</h1>
        <div className="admin-quick-actions">
          <Link to="/admin/destinations/new" className="admin-action-btn">+ Add Destination</Link>
          <Link to="/admin/blogs/new" className="admin-action-btn">✍ Write Blog</Link>
        </div>
      </div>

      {/* Stat cards */}
      <div className="admin-stat-grid">
        {statCards.map((card) => (
          <div key={card.label} className="admin-stat-card">
            <div className="admin-stat-icon">{card.icon}</div>
            <div>
              <div className="admin-stat-value">{card.value}</div>
              <div className="admin-stat-label">{card.label}</div>
              {card.extra && <div className="admin-stat-extra">{card.extra}</div>}
            </div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="admin-charts-grid">
        {/* Signups line chart */}
        <div className="admin-chart-card">
          <h3>New Signups (12 months)</h3>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={analytics?.analytics || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e4d8c8" />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Line type="monotone" dataKey="signups" stroke="#c2410c" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Top destinations bar */}
        <div className="admin-chart-card">
          <h3>Top Destinations by Views</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={(analytics?.topDestinations || []).slice(0, 10)} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#e4d8c8" />
              <XAxis type="number" tick={{ fontSize: 11 }} />
              <YAxis dataKey="name" type="category" tick={{ fontSize: 10 }} width={90} />
              <Tooltip />
              <Bar dataKey="viewCount" fill="#c2410c" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Pie chart */}
        {tagData.length > 0 && (
          <div className="admin-chart-card">
            <h3>Destination Views Distribution</h3>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={tagData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({ name }) => name}>
                  {tagData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Legend />
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
