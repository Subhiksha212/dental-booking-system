import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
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

const JuniorNewPatients = () => {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [appointments, setAppointments] = useState([]);

  useEffect(() => {
    api("/junior/patients")
      .then((res) => {
        if (res?.success) setAppointments(res.data || []);
      })
      .catch((err) => console.error("Error loading new patients:", err));
  }, []);

  const filtered = appointments.filter((a) => {
    const q = search.toLowerCase();
    return (
      (a.patientName || "").toLowerCase().includes(q) ||
      (a.patientId || "").toLowerCase().includes(q) ||
      (a.appointment_date || "").includes(q)
    );
  });

  const openCaseSheet = (a) =>
    navigate(`/junior-dashboard/casesheet?patient_id=${a.patientDbId}&appointment_id=${a.appointmentId}`);

  return (
    <div className="jr-layout">
      <JuniorSidebar />
      <div className="jr-main">
        <h1 className="jr-page-title">New Patients</h1>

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
                <th>Chief Complaint</th>
                <th>Date</th>
                <th>Time</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan="7" className="no-data">No appointments found.</td></tr>
              ) : (
                filtered.map((a, i) => (
                  <tr key={a.appointmentId}>
                    <td>{i + 1}</td>
                    <td
                      className="jr-patient-id"
                      onClick={() => openCaseSheet(a)}
                      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openCaseSheet(a); }}}
                      role="button"
                      tabIndex={0}
                      title="Open Case Sheet"
                    >
                      {a.patientId}
                    </td>
                    <td className="jr-cell-left">{a.patientName}</td>
                    <td className="jr-cell-left">{a.chiefComplaint || "—"}</td>
                    <td>{fmtDate(a.appointment_date)}</td>
                    <td>{a.appointment_time}</td>
                    <td>
                      <span className="jr-badge jr-badge-scheduled">Scheduled</span>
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

export default JuniorNewPatients;
