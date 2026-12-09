import React, { useMemo, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import DoctorSidebar from "../../components/DoctorSidebar";
import "../styles/TransferredPatients.css";
import api from "../../../utils/api";

const TransferredPatients = () => {
  const navigate = useNavigate();
  const [transfers, setTransfers] = useState([]);
  const [search, setSearch] = useState("");

  useEffect(() => {
    api("/doctor/transfers")
      .then((json) => { if (json.success) setTransfers(json.data); })
      .catch((err) => console.error("Error loading transfers:", err));
  }, []);

  const mappedRows = useMemo(() => {
    return transfers.map((item, index) => ({
      sno:            index + 1,
      patientId:      item.patientId || "-",
      name:           item.patientName || "-",
      fromDoctor:     item.fromDoctor || "-",
      phone:          item.mobileNumber || "-",
      chiefComplaint: item.reason || "-",
      timeSlot:       item.appointmentTime || "-",
      status:         item.status || "Pending",
    }));
  }, [transfers]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return mappedRows;
    return mappedRows.filter(
      (row) =>
        row.patientId.toString().toLowerCase().includes(q) ||
        row.name.toLowerCase().includes(q) ||
        row.phone.toLowerCase().includes(q) ||
        row.fromDoctor.toLowerCase().includes(q)
    );
  }, [search, mappedRows]);

  return (
    <div className="layout">
      <DoctorSidebar />

      <div className="dashboard">
        <h1 className="page-title">Transferred Patients</h1>

        <section className="page-card transferred-card">
          <div className="tp-search-wrap">
            <input
              className="tp-search-input"
              type="text"
              placeholder="Search Patient (ID / Name / Phone / Doctor)"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="tp-table-wrap">
            <table className="tp-table">
              <thead>
                <tr>
                  <th>S.No</th>
                  <th>Patient ID</th>
                  <th>Name</th>
                  <th>Transferred From</th>
                  <th>Phone</th>
                  <th>Chief Complaint</th>
                  <th>Time Slot</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredRows.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="tp-empty">No records found.</td>
                  </tr>
                ) : (
                  filteredRows.map((row) => (
                    <tr key={`${row.patientId}-${row.sno}`}>
                      <td>{row.sno}</td>
                      <td>
                        <button
                          type="button"
                          className="tp-patient-link"
                          onClick={() => navigate(`/casesheet/${encodeURIComponent(row.patientId)}`)}
                        >
                          {row.patientId}
                        </button>
                      </td>
                      <td>{row.name}</td>
                      <td>{row.fromDoctor}</td>
                      <td>{row.phone}</td>
                      <td>{row.chiefComplaint}</td>
                      <td>{row.timeSlot}</td>
                      <td>
                        {row.status === "Pending" ? (
                          <span className="tp-status tp-status-pending">Pending</span>
                        ) : row.status === "Completed" ? (
                          <span className="tp-status tp-status-approve">Completed</span>
                        ) : (
                          <span className="tp-status tp-status-no">No Appointment</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
};

export default TransferredPatients;
