import React from "react";

const statusClass = (status) =>
  `status-chip status-${status.toLowerCase().replace(" ", "-")}`;

const AppointmentTable = ({ data, onViewDetails, onMarkCompleted }) => {
  return (
    <div className="table-wrap">
      <table className="custom-table">
        <thead>
          <tr>
            <th>Appointment ID</th>
            <th>Patient ID</th>
            <th>Patient Name</th>
            <th>Gender</th>
            <th>Age</th>
            <th>Phone Number</th>
            <th>Appointment Date</th>
            <th>Appointment Time</th>
            <th>Department</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {data.map((row) => (
            <tr key={row.appointmentId}>
              <td>{row.appointmentId}</td>
              <td>{row.patientId}</td>
              <td>{row.patientName}</td>
              <td>{row.gender}</td>
              <td>{row.age}</td>
              <td>{row.phone}</td>
              <td>{row.appointmentDate}</td>
              <td>{row.appointmentTime}</td>
              <td>{row.department}</td>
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
                  <button className="btn btn-primary btn-sm">Open Case Sheet</button>
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => onMarkCompleted(row.appointmentId)}
                    disabled={row.status === "Completed"}
                  >
                    Mark Completed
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

export default AppointmentTable;
