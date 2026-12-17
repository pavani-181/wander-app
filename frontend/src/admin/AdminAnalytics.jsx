import { useState, useEffect } from "react";
import api from "../services/api";
import { useToast } from "../components/Toast";
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer,
} from "recharts";

export default function AdminAnalytics() {
  const { showToast } = useToast();
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try { const { data } = await api.get("/admin/analytics"); setAnalytics(data); }
      catch { showToast("Failed to load analytics", "error"); }
      finally { setLoading(false); }
    })();
  }, []);

  if (loading) return <div className="admin-loading">Loading analytics…</div>;

  return (
    <div className="admin-page">
      <div className="admin-page-header"><h1>Analytics</h1></div>
      <div className="admin-charts-grid">
        <div className="admin-chart-card full-width">
          <h3>Monthly Signups (12 months)</h3>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={analytics?.analytics || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e4d8c8" />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Line type="monotone" dataKey="signups" stroke="#c2410c" strokeWidth={2} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="admin-chart-card full-width">
          <h3>Top 10 Destinations by Views</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={(analytics?.topDestinations || []).slice(0, 10)} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#e4d8c8" />
              <XAxis type="number" tick={{ fontSize: 11 }} />
              <YAxis dataKey="name" type="category" tick={{ fontSize: 10 }} width={110} />
              <Tooltip />
              <Bar dataKey="viewCount" fill="#c2410c" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
