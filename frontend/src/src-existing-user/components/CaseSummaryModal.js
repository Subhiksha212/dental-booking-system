import React, { useEffect, useState } from "react";
import "./CaseSummaryModal.css";
import logo from "../assets/logo2.png";
import { API_ORIGIN, authHeaders, withAuthToken } from "../../utils/api";

const API_BASE = API_ORIGIN;

export default function CaseSummaryModal({ caseSheetId, onClose }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const patientName = localStorage.getItem("patientName") || "-";
  const patientId   = localStorage.getItem("patientId")   || "-";

  useEffect(() => {
    fetch(`${API_BASE}/api/patients/casesheet-summary/${caseSheetId}`, {
      headers: authHeaders(),
    })
      .then(r => r.json())
      .then(d => {
        if (d.success) setData(d.data);
        else setError(d.message || "Failed to load case summary");
      })
      .catch(() => setError("Network error"))
      .finally(() => setLoading(false));
  }, [caseSheetId]);

  const handlePrint = () => window.print();

  const formatDate = (dateStr) => {
    if (!dateStr) return "-";
    const d = new Date(dateStr);
    return isNaN(d) ? dateStr : d.toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" });
  };

  const medicalHistoryText = (mh) => {
    if (!mh) return "-";
    const parts = [];
    if (Array.isArray(mh.personalHistory)) {
      const ph = mh.personalHistory.filter(Boolean).join(", ");
      if (ph) parts.push(ph);
    } else if (mh.personalHistory && typeof mh.personalHistory === "object") {
      const ph = Object.entries(mh.personalHistory)
        .filter(([, v]) => v)
        .map(([k]) => k)
        .join(", ");
      if (ph) parts.push(ph);
    }
    if (mh.pastDiseases && typeof mh.pastDiseases === "object") {
      const pd = Object.entries(mh.pastDiseases)
        .filter(([, v]) => v)
        .map(([k]) => k)
        .join(", ");
      if (pd) parts.push(pd);
    }
    if (mh.otherDisease) parts.push(mh.otherDisease);
    return parts.length ? parts.join("; ") : "-";
  };

  const SummaryRow = ({ label, children }) => (
    <div className="cs-row">
      <div className="cs-row-label">{label}</div>
      <div className="cs-row-value">{children ?? "-"}</div>
    </div>
  );

  return (
    <div className="eu-app cs-overlay" onClick={(e) => { if (e.target.classList.contains("cs-overlay")) onClose(); }}>
      <div className="cs-modal">

        {/* ── Screen-only controls ── */}
        <div className="cs-controls no-print">
          <button className="cs-print-btn" onClick={handlePrint}>🖨 Print / Save PDF</button>
          <button className="cs-close-btn" onClick={onClose}>✕ Close</button>
        </div>

        {/* ── Printable area ── */}
        <div className="cs-paper" id="cs-printable">

          {/* Hospital header */}
          <div className="cs-header">
            <img src={logo} alt="SRM Logo" className="cs-logo" />
            <div className="cs-hospital-info">
              <h1 className="cs-hospital-name">TRICHY SRM MEDICAL COLLEGE HOSPITAL AND RESEARCH CENTRE</h1>
              <p className="cs-hospital-sub">SRM Nagar, Trichy-Chennai Highway, Irungalur, Trichy – 621105</p>
              <p className="cs-hospital-sub">Contact: 0431 2555555 | Toll Free: 1800 599 1111</p>
            </div>
          </div>
          <hr className="cs-divider" />

          <h2 className="cs-title">Case Summary</h2>

          {/* Patient info */}
          <div className="cs-patient-row">
            <span><strong>Patient Name:</strong> {patientName}</span>
            <span><strong>Patient ID:</strong> {patientId}</span>
            {data?.doctor && <span><strong>Doctor:</strong> {data.doctor}</span>}
            {data?.consultationDate && (
              <span><strong>Date of Visit:</strong> {formatDate(data.consultationDate)}</span>
            )}
          </div>

          {loading && <p className="cs-msg">Loading case summary…</p>}
          {error   && <p className="cs-msg cs-error">{error}</p>}

          {data && (
            <div className="cs-fields">
              <SummaryRow label="Chief Complaint">{data.chiefComplaint || "-"}</SummaryRow>
              <SummaryRow label="History of Present Illness">{data.historyOfPresentIllness || "-"}</SummaryRow>
              <SummaryRow label="Medical History">{medicalHistoryText(data.medicalHistory)}</SummaryRow>
              <SummaryRow label="Drug Allergy">{data.drugAllergy || "-"}</SummaryRow>
              <SummaryRow label="Diagnosis">{data.diagnosis || "-"}</SummaryRow>

              <SummaryRow label="Radiograph">
                {data.radiograph ? (
                  <a
                    className="cs-file-link no-print"
                    href={withAuthToken(`${API_BASE}${data.radiograph}`)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    View Radiograph
                  </a>
                ) : "Not taken"}
                {data.radiograph && (
                  <img className="cs-radiograph-print" src={withAuthToken(`${API_BASE}${data.radiograph}`)} alt="Radiograph" />
                )}
              </SummaryRow>

              <SummaryRow label="Treatment Plan">{data.treatmentPlan || "-"}</SummaryRow>

              <SummaryRow label="Consent">
                {data.consent?.fileUrl ? (
                  <a
                    className="cs-file-link"
                    href={withAuthToken(`${API_BASE}${data.consent.fileUrl}`)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    View Signed Consent (PDF)
                  </a>
                ) : "Not recorded"}
                {data.consent?.videoRecorded && (
                  <span className="cs-consent-video-tag">Video consent recorded</span>
                )}
              </SummaryRow>
            </div>
          )}

          {/* Footer */}
          <div className="cs-footer">
            <div className="cs-sign-block">
              <div className="cs-sign-line" />
              <p>Doctor's Signature</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
