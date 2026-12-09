import React, { useState, useEffect } from "react";
import PastHistoryTable from "./PastHistoryTable";
import AppointmentTable from "./AppointmentTable";
import PatientProfile from "./PatientProfile";
import logo from "../../Assets/home_images/logo2.png";
import { API_ORIGIN, authHeaders } from "../../utils/api";

export default function Dashboard({ onLogout, onReschedule, onNewBooking }) {
  const [activeSection, setActiveSection] = useState("details");

  const patientDbId = localStorage.getItem("patientDbId");
  const [email, setEmail] = useState(localStorage.getItem("patientEmail") || "");
  const [phone, setPhone] = useState(localStorage.getItem("patientPhone") || "");
  const [address, setAddress] = useState("");

  // fetch address on mount
  useEffect(() => {
    const pid = localStorage.getItem("patientDbId");
    if (!pid) return;
    fetch(`${API_ORIGIN}/api/patients/${pid}`, {
      headers: authHeaders(),
    })
      .then(r => r.json())
      .then(d => {
        if (d.success) {
          const parts = [d.door_no, d.street, d.city, d.state].filter(Boolean);
          setAddress(parts.join(", "));
        }
      })
      .catch(() => {});
  }, []);

  const [editField, setEditField] = useState("");
  const [tempValue, setTempValue] = useState({ email: "", phone: "", address: "" });
  const [showModal, setShowModal] = useState(false);
  const [otp, setOtp] = useState(["", "", "", ""]);
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [timer, setTimer] = useState(30);
  const [toast, setToast] = useState({ show: false, message: "", type: "" });

  const handleEdit = (field) => {
    setEditField(field);
    if (field === "all") setTempValue({ email: "", phone: "", address: "" });
    setOtp(["", "", "", ""]); setOtpSent(false); setOtpVerified(false); setTimer(30);
    setShowModal(true);
  };

  const showToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: "", type: "" }), 5000);
  };

  const handleSendOtp = async () => {
    if (!tempValue.email || !tempValue.phone || !tempValue.address) {
      showToast("Please fill all details before sending OTP", "error"); return;
    }
    if (!/^\d{10}$/.test(tempValue.phone)) {
      showToast("Enter a valid 10-digit phone number", "error"); return;
    }
    try {
      const res = await fetch(`${API_ORIGIN}/api/patients/send-profile-otp`, {
        method: "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ email: tempValue.email, phone: tempValue.phone }),
      });
      const data = await res.json();
      if (!data.success) {
        showToast(data.message || "Failed to send OTP", "error");
        return;
      }
      setOtpSent(true);
      setOtpVerified(false);
      setTimer(30);
      setOtp(["", "", "", ""]);
      showToast("OTP sent to your email");
    } catch {
      showToast("Failed to send OTP", "error");
    }
  };

  useEffect(() => {
    let interval;
    if (otpSent && timer > 0 && !otpVerified) {
      interval = setInterval(() => setTimer(p => p - 1), 1000);
    }
    return () => clearInterval(interval);
  }, [otpSent, timer, otpVerified]);

  const handleOtpKeyDown = (e, index) => {
    if (e.key === "Backspace" && !otp[index] && index > 0)
      document.getElementById(`otp-${index - 1}`).focus();
  };

  const handleOtpChange = (value, index) => {
    if (!/^\d?$/.test(value)) return;
    const newOtp = [...otp]; newOtp[index] = value; setOtp(newOtp);
    if (value && index < 3) document.getElementById(`otp-${index + 1}`).focus();
  };

  const handleVerifyOtp = () => {
    if (otp.join("").length < 4) { showToast("Please enter all 4 OTP digits", "error"); return; }
    setOtpVerified(true);
    showToast("OTP entered — click Save to verify and apply changes");
  };

  const handleSave = async () => {
    if (!tempValue.email || !tempValue.phone || !tempValue.address) {
      showToast("All fields required", "error"); return;
    }
    if (!otpSent || otp.join("").length < 4) { showToast("Please enter the OTP sent to your email", "error"); return; }
    try {
      const addressParts = tempValue.address.split(",").map(s => s.trim());
      const res = await fetch(`${API_ORIGIN}/api/patients/${patientDbId}`, {
        method: "PATCH",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          email: tempValue.email,
          phone: tempValue.phone || null,
          street: addressParts[0] || null,
          city: addressParts[1] || null,
          state: addressParts[2] || null,
          otp: otp.join(""),
        }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.message);
      setEmail(tempValue.email); setPhone(tempValue.phone); setAddress(tempValue.address);
      localStorage.setItem("patientEmail", tempValue.email);
      localStorage.setItem("patientPhone", tempValue.phone);
      showToast("Saved successfully");
      handleCancel();
    } catch (err) {
      showToast("Save failed: " + err.message, "error");
    }
  };

  const handleCancel = () => {
    setShowModal(false); setEditField("");
    setOtp(["", "", "", ""]); setOtpSent(false); setOtpVerified(false); setTimer(30);
  };

  return (
    <div className="dashboard-wrapper">
      {toast.show && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}

      <div className="sidebar">
        <img src={logo} alt="SRM Logo" className="eu-logo-image" />

        <div className="sidebar-title">Dashboard</div>

        <div className="sidebar-profile">
          <div className="eu-avatar">
            {(localStorage.getItem("patientName") || "P").charAt(0).toUpperCase()}
          </div>
          <div>
            <h3>{localStorage.getItem("patientName") || "Patient"}</h3>
            <p>Patient Portal</p>
          </div>
        </div>

        <ul className="sidebar-menu">
          <li className={`menu-item ${activeSection === "details" ? "active" : ""}`} onClick={() => setActiveSection("details")}>My Details</li>
          <li className={`menu-item ${activeSection === "history" ? "active" : ""}`} onClick={() => setActiveSection("history")}>Case Summary</li>
          <li className={`menu-item ${activeSection === "appointments" ? "active" : ""}`} onClick={() => setActiveSection("appointments")}>My Appointments</li>
        </ul>

        <button className="eu-logout-btn" onClick={onLogout}>Logout</button>
      </div>

      <div className="dashboard-content">
        {activeSection === "details" && (
          <PatientProfile email={email} phone={phone} address={address} handleEdit={handleEdit} />
        )}
        {activeSection === "history" && <PastHistoryTable />}
        {activeSection === "appointments" && <AppointmentTable onReschedule={onReschedule} onNewBooking={onNewBooking} />}
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal-box">
            <button className="close-btn" onClick={handleCancel}>×</button>
            <h2>Edit Profile</h2>
            {editField === "all" && (
              <>
                <input className="input" placeholder="Enter New Email" value={tempValue.email || ""}
                  onChange={(e) => setTempValue({ ...tempValue, email: e.target.value })} />
                <input className="input" placeholder="Enter New Phone Number" value={tempValue.phone || ""}
                  onChange={(e) => { const v = e.target.value.replace(/\D/g,""); if(v.length<=10) setTempValue({...tempValue,phone:v}); }} />
                <textarea className="input" placeholder="Enter New Address (Street, City, State)"
                  value={tempValue.address || ""} onChange={(e) => setTempValue({...tempValue,address:e.target.value})} />
                {!otpSent && <button className="btn-primary-modern" onClick={handleSendOtp}>Send OTP</button>}
                {otpSent && (
                  <>
                    <div className="otp-box-container">
                      {otp.map((digit, index) => (
                        <input key={index} id={`otp-${index}`} className={`otp-box ${otpVerified ? "otp-success" : ""}`}
                          maxLength="1" value={digit} disabled={otpVerified}
                          onChange={(e) => handleOtpChange(e.target.value, index)}
                          onKeyDown={(e) => handleOtpKeyDown(e, index)} />
                      ))}
                    </div>
                    {!otpVerified && (
                      <>
                        <button className="btn-primary-modern" onClick={handleVerifyOtp}>Verify OTP</button>
                        {timer > 0 ? <p>Resend OTP in <strong>{timer}s</strong></p>
                          : <button className="btn-resend" onClick={handleSendOtp}>Resend OTP</button>}
                      </>
                    )}
                  </>
                )}
              </>
            )}
            <div className="edit-actions">
              <button className="btn-save action-btn" onClick={handleSave}>Save</button>
              <button className="btn-cancel action-btn" onClick={handleCancel}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
