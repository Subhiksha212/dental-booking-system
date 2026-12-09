import React, { useState, useEffect } from "react";
import JuniorSidebar from "../components/JuniorSidebar";
import api from "../../utils/api";
import "../styles/Junior.css";

const MOCK_STATS = { today: 5, inProgress: 2, submitted: 8 };

const JuniorDashboard = () => {
  const [stats, setStats] = useState(MOCK_STATS);

  useEffect(() => {
    api("/junior/dashboard")
      .then((res) => {
        if (res?.success) setStats(res.data);
      })
      .catch((err) => console.error("Error loading dashboard stats:", err));
  }, []);

  return (
    <div className="jr-layout">
      <JuniorSidebar />
      <div className="jr-main">
        <h1 className="jr-page-title">Junior Resident Dashboard</h1>

        {/* ── stat cards ── */}
        <div className="jr-stats-row">
          <div className="jr-stat-card">
            <h4>Today's Queue</h4>
            <p>{stats.today}</p>
          </div>
          <div className="jr-stat-card">
            <h4>In Progress</h4>
            <p className="jr-stat-amber">{stats.inProgress}</p>
          </div>
          <div className="jr-stat-card">
            <h4>Submitted</h4>
            <p className="jr-stat-green">{stats.submitted}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default JuniorDashboard;
