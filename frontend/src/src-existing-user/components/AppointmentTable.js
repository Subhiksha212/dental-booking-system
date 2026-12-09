import React, { useState, useEffect } from "react";
import { API_ORIGIN, authHeaders } from "../../utils/api";
import "./AppointmentTable.css";

export default function AppointmentTable({ onReschedule, onNewBooking }) {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showConfirm, setShowConfirm] = useState(false);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const patientId = localStorage.getItem("patientId");

  useEffect(() => {
    if (!patientId) { setError("Patient ID not found. Please login again."); setLoading(false); return; }
    fetch(`${API_ORIGIN}/api/appointments/patient/${encodeURIComponent(patientId)}`, {
      headers: authHeaders(),
    })
      .then(r => r.json())
      .then(data => {
        if (data.success) setAppointments(data.appointments || []);
        else setError(data.message || "Failed to load appointments");
      })
      .catch(() => setError("Network error loading appointments"))
      .finally(() => setLoading(false));
  }, [patientId]);

  const formatDate = (dateStr) => {
    if (!dateStr) return "-";
    const d = new Date(dateStr);
    if (isNaN(d)) return dateStr;
    return d.toLocaleDateString("en-IN", { day:"2-digit", month:"2-digit", year:"numeric" });
  };

  const formatTime = (timeStr) => {
    if (!timeStr) return { display: "-", meridian: "" };
    const [h, m] = timeStr.split(":").map(Number);
    const meridian = h >= 12 ? "PM" : "AM";
    const hour = h % 12 || 12;
    return { display: `${String(hour).padStart(2,"0")}:${String(m).padStart(2,"0")}`, meridian, rawHour: h, rawMin: m };
  };

  const toDateTime = (appt) => {
    if (!appt.appointment_date) return new Date(0);
    const d = new Date(appt.appointment_date);
    const [h, m] = (appt.appointment_time || "00:00:00").split(":").map(Number);
    d.setHours(h, m, 0, 0);
    return d;
  };

  const now = new Date();

  const getStatus = (appt) => {
    const status = (appt.status || "").toLowerCase();
    if (status === "cancelled") return "cancelled";
    if (toDateTime(appt) < now) return "past";
    return "upcoming";
  };

  const openCancelConfirm = (appt) => { setCancelTarget(appt); setShowConfirm(true); };
  const closePopup = () => { if (cancelling) return; setShowConfirm(false); setCancelTarget(null); };

  const confirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      const res = await fetch(`${API_ORIGIN}/api/appointments/cancel/${cancelTarget.id}`, {
        method: "PUT",
        headers: authHeaders(),
      });
      const data = await res.json();
      if (data.success) {
        setAppointments(prev => prev.map(a => a.id === cancelTarget.id ? { ...a, status: "Cancelled" } : a));
      }
    } catch {}
    setCancelling(false); setShowConfirm(false); setCancelTarget(null);
  };

  const goToReschedule = (appt) => {
    if (!onReschedule) return;
    const { display, meridian } = formatTime(appt.appointment_time);
    onReschedule({
      ...appt,
      date: formatDate(appt.appointment_date),
      time: display,
      meridian,
      doctorName: appt.doctor_name || "Doctor",
      complaint: appt.complaint || "",
      appointmentId: appt.id,
    });
  };

  const sorted = [...appointments].sort((a, b) => toDateTime(b) - toDateTime(a));

  if (loading) return <p style={{padding:"24px"}}>Loading appointments...</p>;
  if (error) return <p style={{padding:"24px",color:"#e53935"}}>{error}</p>;

  return (
    <>
      <div style={{display:'flex',justifyContent:'flex-end',marginBottom:'16px'}}>
        <button
          onClick={onNewBooking}
          style={{background:'#4caf93',color:'#fff',border:'none',padding:'10px 20px',borderRadius:'8px',fontWeight:'600',fontSize:'14px',cursor:'pointer'}}>
          + Book Appointment
        </button>
      </div>

      {showConfirm && (
        <div className="confirm-overlay">
          <div className="confirm-popup">
            <span className="popup-close" onClick={closePopup}>✖</span>
            <h3>Confirm Cancel Appointment</h3>
            <p>Are you sure you want to cancel this appointment?</p>
            <button className="btn-small cancel-btn" onClick={confirmCancel} disabled={cancelling}>
              {cancelling ? "Cancelling..." : "Cancel Appointment"}
            </button>
          </div>
        </div>
      )}

      <div className="table-wrapper">
        {sorted.length === 0 ? (
          <p style={{padding:"24px",color:"#64748b"}}>No appointments found.</p>
        ) : (
          <table className="custom-table">
            <thead>
              <tr>
                <th>S.No</th><th>Date</th><th>Time</th><th>Doctor</th>
                <th>Chief Complaint</th><th>Status</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((item, index) => {
                const { display, meridian } = formatTime(item.appointment_time);
                const statusType = getStatus(item);
                return (
                  <tr key={item.id}>
                    <td>{index + 1}</td>
                    <td>{formatDate(item.appointment_date)}</td>
                    <td>{display} {meridian}</td>
                    <td>{item.doctor_name || "-"}</td>
                    <td>{item.complaint || "-"}</td>
                    <td>
                      {statusType === "cancelled" ? (
                        <span className="status-cancelled">Cancelled</span>
                      ) : statusType === "past" ? (
                        <span className="status-completed">Completed</span>
                      ) : (
                        <div className="action-buttons">
                          <button className="btn-small edit-btn" onClick={() => goToReschedule(item)}>Reschedule</button>
                          <button className="btn-small cancel-btn" onClick={() => openCancelConfirm(item)}>Cancel</button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
