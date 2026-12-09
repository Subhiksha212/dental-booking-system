import React from "react";

const statusClass = (status) =>
  `status-chip status-${status.toLowerCase().replace(" ", "-")}`;

const TransferTable = ({ data, onViewDetails, onAcceptTransfer, onRejectTransfer }) => {
  return (
    <div className="table-wrap">
      <table className="custom-table">
        <thead>
          <tr>
            <th>Transfer ID</th>
            <th>Patient ID</th>
            <th>Patient Name</th>
            <th>Gender</th>
            <th>Age</th>
            <th>From Doctor</th>
            <th>To Doctor</th>
            <th>Transfer Date</th>
            <th>Reason</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {data.map((row) => (
            <tr key={row.transferId}>
              <td>{row.transferId}</td>
              <td>{row.patientId}</td>
              <td>{row.patientName}</td>
              <td>{row.gender}</td>
              <td>{row.age}</td>
              <td>{row.fromDoctor}</td>
              <td>{row.toDoctor}</td>
              <td>{row.transferDate}</td>
              <td>{row.reason}</td>
              <td>
                <span className={statusClass(row.status)}>{row.status}</span>
              </td>
              <td>
                <div className="table-actions">
                  <button
                    className="btn btn-outline btn-sm"
                    onClick={() => onViewDetails(row)}
                  >
                    View Details
                  </button>
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => onAcceptTransfer(row.transferId)}
                  >
                    Accept Transfer
                  </button>
                  <button
                    className="btn btn-danger btn-sm"
                    onClick={() => onRejectTransfer(row.transferId)}
                  >
                    Reject Transfer
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default TransferTable;
