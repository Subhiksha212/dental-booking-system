import React from "react";

const AppointmentDetailsModal = ({ appointment, onClose }) => {
  return (
    <div className="modal-overlay">
      <div className="modal-card">
        <h2>Appointment Details</h2>

        <div className="modal-section">
          <h3>Patient Information</h3>
          <p>
            <strong>Patient ID:</strong> {appointment.patientId}
          </p>
          <p>
            <strong>Patient Name:</strong> {appointment.patientName}
          </p>
          <p>
            <strong>Gender:</strong> {appointment.gender}
          </p>
          <p>
            <strong>Age:</strong> {appointment.age}
          </p>
          <p>
            <strong>Mobile Number:</strong> {appointment.phone}
          </p>
          <p>
            <strong>Email:</strong> {appointment.email}
          </p>
        </div>

        <div className="modal-section">
          <h3>Appointment Information</h3>
          <p>
            <strong>Appointment ID:</strong> {appointment.appointmentId}
          </p>
          <p>
            <strong>Appointment Date:</strong> {appointment.appointmentDate}
          </p>
          <p>
            <strong>Appointment Time:</strong> {appointment.appointmentTime}
          </p>
          <p>
            <strong>Department:</strong> {appointment.department}
          </p>
          <p>
            <strong>Status:</strong> {appointment.status}
          </p>
        </div>

        <div className="modal-actions">
          <button className="btn btn-primary">Open Case Sheet</button>
          <button className="btn btn-outline" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default AppointmentDetailsModal;
