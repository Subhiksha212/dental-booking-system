import React, { useEffect, useState } from "react";
import "./PrescriptionModal.css";
import logo from "../assets/logo2.png";
import { API_ORIGIN, authHeaders } from "../../utils/api";

export default function PrescriptionModal({ prescriptionId, onClose }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const patientName = localStorage.getItem("patientName") || "-";
  const patientId   = localStorage.getItem("patientId")   || "-";

  useEffect(() => {
    fetch(`${API_ORIGIN}/api/patients/prescription/${prescriptionId}`, {
      headers: authHeaders(),
    })
      .then(r => r.json())
      .then(d => {
        if (d.success) setData(d.data);
        else setError(d.message || "Failed to load prescription");
      })
      .catch(() => setError("Network error"))
      .finally(() => setLoading(false));
  }, [prescriptionId]);

  const handlePrint = () => window.print();

  const formatDate = (dateStr) => {
    if (!dateStr) return "-";
    const d = new Date(dateStr);
    return isNaN(d) ? dateStr : d.toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" });
  };

  const dosageLabel = (d) => {
    const parts = [];
    if (d.M)  parts.push("Morning");
    if (d.AN) parts.push("Afternoon");
    if (d.E)  parts.push("Evening");
    if (d.N)  parts.push("Night");
    return parts.length ? parts.join(", ") : "-";
  };

  return (
    <div className="eu-app prx-overlay" onClick={(e) => { if (e.target.classList.contains("prx-overlay")) onClose(); }}>
      <div className="prx-modal">

        {/* ── Screen-only controls ── */}
        <div className="prx-controls no-print">
          <button className="prx-print-btn" onClick={handlePrint}>🖨 Print / Save PDF</button>
          <button className="prx-close-btn" onClick={onClose}>✕ Close</button>
        </div>

        {/* ── Printable area ── */}
        <div className="prx-paper" id="prx-printable">

          {/* Hospital header */}
          <div className="prx-header">
            <img src={logo} alt="SRM Logo" className="prx-logo" />
            <div className="prx-hospital-info">
              <h1 className="prx-hospital-name">TRICHY SRM MEDICAL COLLEGE HOSPITAL AND RESEARCH CENTRE</h1>
              <p className="prx-hospital-sub">SRM Nagar, Trichy-Chennai Highway, Irungalur, Trichy – 621105</p>
              <p className="prx-hospital-sub">Contact: 0431 2555555 | Toll Free: 1800 599 1111</p>
            </div>
          </div>
          <hr className="prx-divider" />

          <h2 className="prx-title">Prescription</h2>

          {/* Patient info */}
          <div className="prx-patient-row">
            <span><strong>Patient Name:</strong> {patientName}</span>
            <span><strong>Patient ID:</strong> {patientId}</span>
            {data?.next_visit_date && (
              <span><strong>Next Visit:</strong> {formatDate(data.next_visit_date)}</span>
            )}
          </div>

          {loading && <p className="prx-msg">Loading prescription…</p>}
          {error   && <p className="prx-msg prx-error">{error}</p>}

          {data && (
            <>
              {/* Medicines table */}
              {data.medicines.length > 0 ? (
                <table className="prx-table">
                  <thead>
                    <tr>
                      <th>No.</th>
                      <th>Type</th>
                      <th>Medicine Name</th>
                      <th>Timing</th>
                      <th>Qty / Dose</th>
                      <th>Food</th>
                      <th>Duration</th>
                      <th>Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.medicines.map((m, i) => (
                      <tr key={i}>
                        <td>{i + 1}</td>
                        <td>{m.type || "-"}</td>
                        <td><strong>{m.name || "-"}</strong></td>
                        <td>{dosageLabel(m.dosage)}</td>
                        <td>{m.quantityPerIntake || "-"}</td>
                        <td>{m.food || "-"}</td>
                        <td>{m.duration || "-"}</td>
                        <td>{m.notes || "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="prx-msg">No medicines prescribed.</p>
              )}

              {/* Advice */}
              {data.advice && (
                <div className="prx-advice">
                  <strong>Advice / Instructions:</strong>
                  <p>{data.advice}</p>
                </div>
              )}

              {/* Footer */}
              <div className="prx-footer">
                <div className="prx-sign-block">
                  <div className="prx-sign-line" />
                  <p>Doctor's Signature</p>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
