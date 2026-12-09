import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import JuniorSidebar from "../components/JuniorSidebar";
import api from "../../utils/api";
import "../styles/Junior.css";

const STATUS_CONFIG = {
  submitted:          { label: "Under Review",        cls: "jr-badge-submitted" },
  sent_back:          { label: "Sent Back",            cls: "jr-badge-sent-back" },
  complete_requested: { label: "Complete Requested",   cls: "jr-badge-complete" },
  forwarded_to_senior:{ label: "Forwarded to Senior",  cls: "jr-badge-forwarded" },
  approved:           { label: "Approved",             cls: "jr-badge-approved" },
};

const JuniorMyCasesheets = () => {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [casesheets, setCasesheets] = useState([]);

  useEffect(() => {
    api("/junior/casesheets")
      .then((res) => {
        if (res?.success) setCasesheets(res.data || []);
      })
      .catch((err) => console.error("Error loading casesheets:", err));
  }, []);

  const filtered = casesheets.filter((c) => {
    const q = search.toLowerCase();
    return (
      (c.patientName || "").toLowerCase().includes(q) ||
      (c.patientId || "").toLowerCase().includes(q)
    );
  });

  const getActionButton = (cs) => {
    if (cs.status === "sent_back") {
      return (
        <button
          className="jr-attend-btn"
          onClick={() => navigate(`/junior-dashboard/casesheet?casesheet_id=${cs.casesheetId}&mode=edit`)}
        >
          Edit & Resubmit
        </button>
      );
    }
    if (cs.status === "complete_requested") {
      return (
        <button
          className="jr-complete-btn"
          onClick={() => navigate(`/junior-dashboard/casesheet?casesheet_id=${cs.casesheetId}&mode=complete`)}
        >
          Complete
        </button>
      );
    }
    return (
      <button
        className="jr-view-btn"
        onClick={() => navigate(`/junior-dashboard/casesheet?casesheet_id=${cs.casesheetId}&mode=view`)}
      >
        View
      </button>
    );
  };

  const getExtraInfo = (cs) => {
    if (cs.status === "sent_back" && cs.extra?.reason) {
      return (
        <div className="jr-extra-info jr-extra-sent-back">
          <strong>Reason:</strong> {cs.extra.reason}
        </div>
      );
    }
    if (cs.status === "complete_requested" && cs.extra?.instruction) {
      return (
        <div className="jr-extra-info jr-extra-complete">
          <strong>Instruction:</strong> {cs.extra.instruction}
        </div>
      );
    }
    if (cs.status === "forwarded_to_senior" && cs.extra?.forwardedTo) {
      return (
        <div className="jr-extra-info jr-extra-forwarded">
          <strong>Forwarded to:</strong> {cs.extra.forwardedTo}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="jr-layout">
      <JuniorSidebar />
      <div className="jr-main">
        <h1 className="jr-page-title">My Casesheets</h1>

        <div className="jr-search-bar">
          <input
            type="text"
            className="jr-search-input"
            placeholder="Search by name / patient ID"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="jr-table-wrapper">
          <table className="jr-table">
            <thead>
              <tr>
                <th>S.No</th>
                <th>Patient ID</th>
                <th>Patient Name</th>
                <th>Submitted At</th>
                <th>Status</th>
                <th>Details</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan="7" className="no-data">No casesheets found.</td></tr>
              ) : (
                filtered.map((cs, i) => {
                  const cfg = STATUS_CONFIG[cs.status] || { label: cs.status, cls: "jr-badge-submitted" };
                  return (
                    <tr key={cs.casesheetId}>
                      <td>{i + 1}</td>
                      <td>{cs.patientId}</td>
                      <td className="jr-cell-left">{cs.patientName}</td>
                      <td>{cs.submittedAt}</td>
                      <td>
                        <span className={`jr-badge ${cfg.cls}`}>{cfg.label}</span>
                      </td>
                      <td className="jr-cell-left">{getExtraInfo(cs)}</td>
                      <td>{getActionButton(cs)}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default JuniorMyCasesheets;
