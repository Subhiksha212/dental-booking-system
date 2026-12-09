import React from "react";

export default function PatientProfile({ email, phone, address, handleEdit }) {
  const patientName = localStorage.getItem("patientName") || "-";
  const patientId = localStorage.getItem("patientId") || "-";

  return (
    <div className="details-card">
      <div className="section-header">
        <h2>My Profile</h2>
        <p>Your personal information from our records</p>
      </div>

      <div className="profile-horizontal">
        <div className="profile-field">
          <label className="profile-label">Patient Name</label>
          <input className="profile-input" value={patientName} disabled />
        </div>
        <div className="profile-field">
          <label className="profile-label">Patient ID</label>
          <input className="profile-input" value={patientId} disabled />
        </div>
      </div>

      <div className="profile-horizontal" style={{ marginTop: "16px" }}>
        <div className="profile-field">
          <label className="profile-label">Email</label>
          <input className="profile-input" value={email || "-"} disabled />
        </div>
        <div className="profile-field">
          <label className="profile-label">Phone</label>
          <input className="profile-input" value={phone || "-"} disabled />
        </div>
        <div className="profile-field">
          <label className="profile-label">Address</label>
          <input className="profile-input" value={address || "-"} disabled />
        </div>
      </div>

      <div className="profile-actions">
        <button className="btn-small" onClick={() => handleEdit("all")}>Edit</button>
      </div>
    </div>
  );
}
