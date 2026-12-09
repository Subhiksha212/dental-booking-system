import React, { useState, useEffect } from 'react';
import Sidebar from '../../components/Sidebar';
import '../styles/DoctorAppointments.css';
import api from '../../../utils/api';

const DoctorAppointments = () => {
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [showResults, setShowResults] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api('/hod/doctors-list')
      .then((json) => { if (json.success) setDoctors(json.data); })
      .catch((err) => console.error('Error loading doctors:', err));
  }, []);

  const getStatusClass = (status) => {
    if (status === 'Completed') return 'status-completed';
    if (status === 'Cancelled') return 'status-cancelled';
    return 'status-pending';
  };

  const handleSearch = () => {
    if (!selectedDoctorId || !fromDate || !toDate) {
      alert('Please select doctor and date range');
      return;
    }
    if (new Date(fromDate) > new Date(toDate)) {
      alert('From Date cannot be later than To Date');
      return;
    }

    setLoading(true);
    api(`/hod/appointments?doctor_id=${selectedDoctorId}&from_date=${fromDate}&to_date=${toDate}&all_statuses=true`)
      .then((json) => {
        if (json.success) setAppointments(json.data);
        setShowResults(true);
        setLoading(false);
      })
      .catch((err) => {
        console.error('Error loading appointments:', err);
        setLoading(false);
      });
  };

  return (
    <div className="layout">
      <Sidebar />
      <div className="dashboard">
        <h1 className="page-title">Doctor Appointments</h1>

        <div className="filter-section">
          <div className="filter-group">
            <label htmlFor="doctor-select">Doctor Name</label>
            <select
              id="doctor-select"
              value={selectedDoctorId}
              onChange={(e) => setSelectedDoctorId(e.target.value)}
              className="filter-input"
            >
              <option value="">Select Doctor</option>
              {doctors.map((doc) => (
                <option key={doc.id} value={doc.id}>{doc.name}</option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label htmlFor="from-date">From Date</label>
            <input
              id="from-date"
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="filter-input"
            />
          </div>

          <div className="filter-group">
            <label htmlFor="to-date">To Date</label>
            <input
              id="to-date"
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="filter-input"
            />
          </div>

          <button className="search-button" onClick={handleSearch}>Search</button>
        </div>

        {loading && <div style={{ padding: '16px' }}>Loading...</div>}

        {!loading && showResults && (
          <div className="table-container">
            <table className="appointments-table">
              <thead>
                <tr>
                  <th>S.No</th>
                  <th>Patient ID</th>
                  <th>Name</th>
                  <th>Phone</th>
                  <th>Chief Complaint</th>
                  <th>Time Slot</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {appointments.length === 0 ? (
                  <tr>
                    <td colSpan="7" style={{ textAlign: 'center', padding: '16px' }}>No appointments found.</td>
                  </tr>
                ) : (
                  appointments.map((appt, index) => (
                    <tr key={appt.appointmentId}>
                      <td>{index + 1}</td>
                      <td>{appt.patientId}</td>
                      <td>{appt.patientName}</td>
                      <td>{appt.phone || '-'}</td>
                      <td>{appt.chiefComplaint || '-'}</td>
                      <td>{appt.timeSlot}</td>
                      <td>
                        <span className={`status-badge ${getStatusClass(appt.status)}`}>
                          {appt.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default DoctorAppointments;
