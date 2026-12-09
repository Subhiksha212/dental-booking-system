import React, { useState, useEffect } from 'react';
import Sidebar from '../../components/Sidebar';
import '../styles/AppointmentTransfer.css';
import api from '../../../utils/api';

const AppointmentTransfer = () => {
  const [fromDoctorId, setFromDoctorId] = useState('');
  const [toDoctorId, setToDoctorId] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [showResults, setShowResults] = useState(false);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api('/hod/doctors-list')
      .then((json) => { if (json.success) setDoctors(json.data); })
      .catch((err) => console.error('Error loading doctors:', err));
  }, []);

  const getStatusClass = (status) =>
    status === 'Completed' ? 'status-completed' : 'status-pending';

  const isTransferable = (status) =>
    !['Completed', 'Cancelled', 'No Show'].includes(status);

  const handleSearch = () => {
    if (!fromDoctorId || !toDoctorId || !fromDate || !toDate) {
      alert('Please select doctors and dates');
      return;
    }
    if (new Date(fromDate) > new Date(toDate)) {
      alert('From Date cannot be later than To Date');
      return;
    }
    if (fromDoctorId === toDoctorId) {
      alert('From Doctor and To Doctor cannot be the same');
      return;
    }

    setLoading(true);
    setSelectedIds(new Set());
    api(`/hod/appointments?doctor_id=${fromDoctorId}&from_date=${fromDate}&to_date=${toDate}`)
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

  const handleCheckboxChange = (appointmentId) => {
    const updated = new Set(selectedIds);
    if (updated.has(appointmentId)) updated.delete(appointmentId);
    else updated.add(appointmentId);
    setSelectedIds(updated);
  };

  const handleSelectAll = (e) => {
    if (e.target.checked)
      setSelectedIds(new Set(appointments.filter((a) => isTransferable(a.status)).map((a) => a.appointmentId)));
    else setSelectedIds(new Set());
  };

  const transferableCount = appointments.filter((a) => isTransferable(a.status)).length;

  const handleTransferClick = () => {
    if (selectedIds.size === 0) {
      alert('Please select at least one patient');
      return;
    }
    setShowConfirmation(true);
  };

  const handleConfirmTransfer = () => {
    api('/hod/transfer', {
      method: 'POST',
      body: JSON.stringify({
        from_doctor_id: fromDoctorId,
        to_doctor_id: toDoctorId,
        appointment_ids: Array.from(selectedIds),
      }),
    })
      .then((json) => {
        if (json.success) {
          alert('Transfer Successful');
          setShowConfirmation(false);
          setShowResults(false);
          setFromDoctorId('');
          setToDoctorId('');
          setFromDate('');
          setToDate('');
          setSelectedIds(new Set());
          setAppointments([]);
        } else {
          alert('Transfer failed: ' + json.message);
        }
      })
      .catch((err) => {
        console.error('Transfer error:', err);
        alert('Transfer failed. Please try again.');
      });
  };

  const getDoctorName = (id) => doctors.find((d) => String(d.id) === String(id))?.name || '';

  return (
    <div className="layout">
      <Sidebar />
      <div className="dashboard">
        <h1 className="page-title">Appointment Transfer</h1>

        <div className="filter-section">
          <div className="filter-group">
            <label htmlFor="from-doctor-select">From Doctor</label>
            <select
              id="from-doctor-select"
              value={fromDoctorId}
              onChange={(e) => setFromDoctorId(e.target.value)}
              className="filter-input"
            >
              <option value="">Select Doctor</option>
              {doctors.map((doc) => (
                <option key={doc.id} value={doc.id}>{doc.name}</option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label htmlFor="to-doctor-select">To Doctor</label>
            <select
              id="to-doctor-select"
              value={toDoctorId}
              onChange={(e) => setToDoctorId(e.target.value)}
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
          <>
            <div className="table-container">
              <table className="patients-table">
                <thead>
                  <tr>
                    <th>
                      <input
                        type="checkbox"
                        onChange={handleSelectAll}
                        checked={transferableCount > 0 && selectedIds.size === transferableCount}
                        disabled={transferableCount === 0}
                      />
                    </th>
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
                      <td colSpan="8" style={{ textAlign: 'center', padding: '16px' }}>
                        No appointments found.
                      </td>
                    </tr>
                  ) : (
                    appointments.map((appt, index) => (
                      <tr
                        key={appt.appointmentId}
                        style={!isTransferable(appt.status) ? { opacity: 0.45 } : {}}
                      >
                        <td>
                          <input
                            type="checkbox"
                            checked={selectedIds.has(appt.appointmentId)}
                            disabled={!isTransferable(appt.status)}
                            onChange={() => handleCheckboxChange(appt.appointmentId)}
                          />
                        </td>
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

            {appointments.length > 0 && (
              <button className="transfer-button" onClick={handleTransferClick}>
                Transfer Selected Patients
              </button>
            )}
          </>
        )}

        {showConfirmation && (
          <div className="modal-overlay">
            <div className="modal-content">
              <h2>Transfer Confirmation</h2>
              <div className="confirmation-details">
                <p><strong>From Doctor:</strong><span>{getDoctorName(fromDoctorId)}</span></p>
                <p><strong>To Doctor:</strong><span>{getDoctorName(toDoctorId)}</span></p>
                <p><strong>From Date:</strong><span>{fromDate}</span></p>
                <p><strong>To Date:</strong><span>{toDate}</span></p>
                <p><strong>Selected Patients:</strong><span>{selectedIds.size}</span></p>
              </div>
              <div className="modal-buttons">
                <button className="cancel-button" onClick={() => setShowConfirmation(false)}>Cancel</button>
                <button className="confirm-button" onClick={handleConfirmTransfer}>Confirm</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AppointmentTransfer;
