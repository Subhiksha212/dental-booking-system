import React, { useState, useEffect } from "react";
import JuniorSidebar from "../components/JuniorSidebar";
import api from "../../utils/api";
import "../styles/Junior.css";

const fmtDate = (dt) => {
  if (!dt) return "—";
  const d = new Date(dt);
  if (isNaN(d)) return dt;
  const dd   = String(d.getDate()).padStart(2, "0");
  const mm   = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
};

const daysUntil = (dateStr) => {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const target = new Date(dateStr); target.setHours(0, 0, 0, 0);
  return Math.round((target - today) / (1000 * 60 * 60 * 24));
};

const formatTime = (t) => {
  if (!t) return "—";
  if (/[AP]M$/i.test(String(t))) return String(t).trim();
  const [h, m] = String(t).split(":").map(Number);
  const period = h >= 12 ? "PM" : "AM";
  const hour = h % 12 || 12;
  return `${String(hour).padStart(2, "0")}:${String(m).padStart(2, "0")} ${period}`;
};

const JuniorAppointmentList = () => {
  const [search, setSearch] = useState("");
  const [followups, setFollowups] = useState([]);

  useEffect(() => {
    api("/junior/followups")
      .then((res) => {
        if (res?.success) setFollowups(res.data || []);
      })
      .catch((err) => console.error("Error loading followups:", err));
  }, []);

  const filtered = followups
    .filter((a) => {
      const q = search.toLowerCase();
      return (
        a.patientName.toLowerCase().includes(q) ||
        a.patientId.toLowerCase().includes(q) ||
        a.nextVisitDate.includes(q)
      );
    })
    .sort((a, b) => new Date(a.nextVisitDate) - new Date(b.nextVisitDate));

  return (
    <div className="jr-layout">
      <JuniorSidebar />
      <div className="jr-main">
        <h1 className="jr-page-title">Appointment List</h1>

        <div className="jr-search-bar">
          <input
            type="text"
            className="jr-search-input"
            placeholder="Search by name / patient ID / date"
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
                <th>Reason for Visit</th>
                <th>Last Visit</th>
                <th>Next Visit Date</th>
                <th>Time Slot</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan="8" className="no-data">No upcoming appointments found.</td></tr>
              ) : (
                filtered.map((a, i) => {
                  const days = daysUntil(a.nextVisitDate);
                  return (
                    <tr key={a.id}>
                      <td>{i + 1}</td>
                      <td className="jr-patient-id">{a.patientId}</td>
                      <td className="jr-cell-left">{a.patientName}</td>
                      <td className="jr-cell-left">{a.reason}</td>
                      <td>{fmtDate(a.lastVisitDate)}</td>
                      <td>{fmtDate(a.nextVisitDate)}</td>
                      <td>{formatTime(a.timeSlot)}</td>
                      <td>
                        {days <= 0 ? (
                          <span className="jr-badge jr-badge-scheduled">Due Today</span>
                        ) : (
                          <span className="jr-badge jr-badge-forwarded">In {days} day{days > 1 ? "s" : ""}</span>
                        )}
                      </td>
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

export default JuniorAppointmentList;
