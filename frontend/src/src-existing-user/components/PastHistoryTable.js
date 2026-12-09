import React, { useEffect, useState } from "react";
import "./PastHistoryTable.css";
import PrescriptionModal from "./PrescriptionModal";
import CaseSummaryModal from "./CaseSummaryModal";
import { API_ORIGIN, authHeaders } from "../../utils/api";

const PastHistoryTable = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openPrescriptionId, setOpenPrescriptionId] = useState(null);
  const [openSummaryId, setOpenSummaryId] = useState(null);

  useEffect(() => {
    const patientDbId = localStorage.getItem("patientDbId");
    if (!patientDbId) { setLoading(false); return; }
    fetch(`${API_ORIGIN}/api/patients/history/${patientDbId}`, {
      headers: authHeaders(),
    })
      .then(r => r.json())
      .then(d => setData(Array.isArray(d) ? d : []))
      .catch(() => setData([]))
      .finally(() => setLoading(false));
  }, []);

  const formatDate = (dateStr) => {
    if (!dateStr) return "-";
    const d = new Date(dateStr);
    if (isNaN(d)) return dateStr;
    return d.toLocaleDateString("en-IN", { day: "2-digit", month: "2-digit", year: "numeric" });
  };

  if (loading) return <p style={{ padding: "24px" }}>Loading history…</p>;

  return (
    <>
      {openPrescriptionId && (
        <PrescriptionModal
          prescriptionId={openPrescriptionId}
          onClose={() => setOpenPrescriptionId(null)}
        />
      )}

      {openSummaryId && (
        <CaseSummaryModal
          caseSheetId={openSummaryId}
          onClose={() => setOpenSummaryId(null)}
        />
      )}

      <div className="past-history-table-wrapper">
        <div className="past-history-table-scroll">
          <table className="past-history-table">
            <thead>
              <tr>
                <th>S.No</th>
                <th>Date of Visit</th>
                <th>Doctor Name</th>
                <th>Complaint</th>
                <th>Treatment Done</th>
                <th>Summary</th>
                <th>Prescription</th>
              </tr>
            </thead>
            <tbody>
              {data.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: "center", padding: "20px" }}>
                    No past history available
                  </td>
                </tr>
              ) : data.map((row, index) => (
                <tr key={row.id || index}>
                  <td>{index + 1}</td>
                  <td>{formatDate(row.date)}</td>
                  <td>{row.doctor || "-"}</td>
                  <td>{row.complaint || "-"}</td>
                  <td>{row.treatment || "-"}</td>
                  <td>
                    {row.id ? (
                      <button
                        type="button"
                        className="past-history-link-btn"
                        onClick={() => setOpenSummaryId(row.id)}
                      >
                        View
                      </button>
                    ) : "-"}
                  </td>
                  <td>
                    {row.prescriptionId ? (
                      <button
                        type="button"
                        className="past-history-link-btn"
                        onClick={() => setOpenPrescriptionId(row.prescriptionId)}
                      >
                        View PDF
                      </button>
                    ) : "-"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
};

export default PastHistoryTable;
