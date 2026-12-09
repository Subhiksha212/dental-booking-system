import React from "react";

const TransferDetailsModal = ({ transfer, onClose, onAccept, onReject }) => {
  return (
    <div className="modal-overlay">
      <div className="modal-card">
        <h2>Transfer Details</h2>

        <div className="modal-section">
          <h3>Patient Information</h3>
          <p>
            <strong>Patient ID:</strong> {transfer.patientId}
          </p>
          <p>
            <strong>Patient Name:</strong> {transfer.patientName}
          </p>
          <p>
            <strong>Gender:</strong> {transfer.gender}
          </p>
          <p>
            <strong>Age:</strong> {transfer.age}
          </p>
          <p>
            <strong>Mobile Number:</strong> {transfer.mobileNumber}
          </p>
        </div>

        <div className="modal-section">
          <h3>Transfer Information</h3>
          <p>
            <strong>Transfer ID:</strong> {transfer.transferId}
          </p>
          <p>
            <strong>From Doctor:</strong> {transfer.fromDoctor}</p>
          <p>
            <strong>To Doctor:</strong> {transfer.toDoctor}
          </p>
          <p>
            <strong>Transfer Date:</strong> {transfer.transferDate}
          </p>
          <p>
            <strong>Reason:</strong> {transfer.reason}
          </p>
          <p>
            <strong>Notes:</strong> {transfer.notes}
          </p>
        </div>

        <div className="modal-actions">
          <button className="btn btn-primary" onClick={onAccept}>
            Accept Transfer
          </button>
          <button className="btn btn-danger" onClick={onReject}>
            Reject Transfer
          </button>
          <button className="btn btn-outline" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default TransferDetailsModal;
