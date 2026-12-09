import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import IntermediateSidebar from "../components/IntermediateSidebar";
import api from "../../utils/api";
import "../styles/Intermediate.css";

const IntermediateDashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState({ pending: 0, forwarded: 0, consulting: 0 });
  const [recentList, setRecentList] = useState([]);

  useEffect(() => {
    api("/intermediate/dashboard")
      .then((res) => { if (res?.success) setStats(res.data); })
      .catch((err) => console.error("Error loading dashboard stats:", err));

    api("/intermediate/pending")
      .then((res) => { if (res?.success) setRecentList((res.data || []).slice(0, 5)); })
      .catch((err) => console.error("Error loading recent submissions:", err));
  }, []);

  return (
    <div className="im-layout">
      <IntermediateSidebar />
      <div className="im-main">
        <h1 className="im-page-title">Intermediate OP Dashboard</h1>

        <div className="im-stats-row">
          <div className="im-stat-card">
            <h4>Pending Review</h4>
            <p>{stats.pending}</p>
          </div>
          <div className="im-stat-card">
            <h4>Forwarded</h4>
            <p>{stats.forwarded}</p>
          </div>
          <div className="im-stat-card">
            <h4>Consulting</h4>
            <p>{stats.consulting}</p>
          </div>
        </div>

        <h2 style={{ fontSize: "17px", fontWeight: 700, color: "#374151", marginBottom: "14px" }}>
          Recent Submissions
        </h2>

        <div className="im-table-wrapper">
          <table className="im-table">
            <thead>
              <tr>
                <th>Patient ID</th>
                <th>Patient Name</th>
                <th>Submitted By</th>
                <th>Date</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {recentList.map((r) => (
                <tr key={r.casesheetId}>
                  <td>{r.patientId}</td>
                  <td>{r.patientName}</td>
                  <td>{r.submittedBy}</td>
                  <td>{r.submittedAt}</td>
                  <td>
                    <button
                      className="im-view-btn"
                      onClick={() => navigate(`/intermediate-dashboard/review/${r.casesheetId}`)}
                    >
                      Review
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default IntermediateDashboard;
