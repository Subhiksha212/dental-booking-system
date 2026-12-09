import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import IntermediateSidebar from "../components/IntermediateSidebar";
import api from "../../utils/api";
import "../styles/Intermediate.css";

const statusBadge = (status) => {
  const map = {
    pending_intermediate: { cls: "im-badge-pending",    label: "Pending" },
    sent_back_to_junior:  { cls: "im-badge-sent-back",  label: "Sent Back" },
    forwarded_to_senior:  { cls: "im-badge-forwarded",  label: "Forwarded" },
    consulting:           { cls: "im-badge-consulting",  label: "Consulting" },
  };
  const b = map[status] || { cls: "im-badge-pending", label: status };
  return <span className={`im-badge ${b.cls}`}>{b.label}</span>;
};

const DB_STATUS_MAP = { Waiting: "pending_intermediate" };

const IntermediatePendingList = () => {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [list, setList] = useState([]);

  useEffect(() => {
    api("/intermediate/pending")
      .then((res) => {
        if (res?.success) {
          setList((res.data || []).map((r) => ({ ...r, status: DB_STATUS_MAP[r.status] || r.status })));
        }
      })
      .catch((err) => console.error("Error loading pending list:", err));
  }, []);

  const filtered = list.filter((r) => {
    const q = search.toLowerCase();
    return (
      (r.patientName || "").toLowerCase().includes(q) ||
      (r.patientId || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="im-layout">
      <IntermediateSidebar />
      <div className="im-main">
        <h1 className="im-page-title">Pending Reviews</h1>

        <div style={{ marginBottom: "16px" }}>
          <input
            type="text"
            placeholder="Search by name / patient ID"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              padding: "10px 14px",
              border: "1px solid #d1d5db",
              borderRadius: "6px",
              fontSize: "14px",
              width: "320px",
              outline: "none",
            }}
          />
        </div>

        <div className="im-table-wrapper">
          <table className="im-table">
            <thead>
              <tr>
                <th>S.No</th>
                <th>Patient ID</th>
                <th>Patient Name</th>
                <th>Submitted By</th>
                <th>Date</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan="7" className="no-data">No casesheets found.</td></tr>
              ) : (
                filtered.map((r, i) => (
                  <tr key={r.casesheetId}>
                    <td>{i + 1}</td>
                    <td>{r.patientId}</td>
                    <td>{r.patientName}</td>
                    <td>{r.submittedBy}</td>
                    <td>{r.submittedAt}</td>
                    <td>{statusBadge(r.status)}</td>
                    <td>
                      <button
                        className="im-view-btn"
                        onClick={() => navigate(`/intermediate-dashboard/review/${r.casesheetId}`)}
                      >
                        Review
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default IntermediatePendingList;
