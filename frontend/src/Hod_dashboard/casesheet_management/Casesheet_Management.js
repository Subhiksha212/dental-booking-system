import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './Casesheet_Management.css';
import Sidebar from '../components/Sidebar';
import api from '../../utils/api';

const fmtDate = (dt) => {
  if (!dt) return '-';
  const d = new Date(dt);
  if (isNaN(d)) return dt;
  const dd   = String(d.getDate()).padStart(2, '0');
  const mm   = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
};

const Casesheet_Management = () => {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedRedo, setSelectedRedo] = useState(null);
  const [redoReason, setRedoReason] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    api('/hod/casesheets')
      .then((json) => {
        if (json.success) setRows(json.data);
        else setError(json.message || 'Failed to load');
      })
      .catch((err) => setError(err.message || 'Unknown error'))
      .finally(() => setLoading(false));
  }, []);

  const handleStatusChange = (row, newStatus) => {
    if (newStatus === 'Approve') {
      updateStatus(row, 'Approved', null);
    } else if (newStatus === 'Redo') {
      setSelectedRedo(row);
      setRedoReason('');
    }
  };

  const updateStatus = (row, status, reason) => {
    api(`/hod/casesheets/${row.caseSheetId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, redo_reason: reason }),
    })
      .then((json) => {
        if (!json.success) { alert('Failed: ' + json.message); return; }
        setRows((prev) =>
          prev.map((r) =>
            r.caseSheetId === row.caseSheetId
              ? { ...r, status, redoReason: reason || r.redoReason }
              : r
          )
        );
        if (status === 'Approved') alert(`Case sheet approved for ${row.patientName}`);
        if (status === 'Redo Requested') alert(`Redo request submitted for ${row.patientName}`);
      })
      .catch((err) => alert('Error: ' + err.message));
  };

  const submitRedo = () => {
    if (!selectedRedo || !redoReason.trim()) {
      alert('Please enter a redo reason');
      return;
    }
    updateStatus(selectedRedo, 'Redo Requested', redoReason);
    setSelectedRedo(null);
    setRedoReason('');
  };

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'Approved':   return 'status-badge status-badge-approved';
      case 'Redo Requested': return 'status-badge status-badge-redo';
      case 'Completed':  return 'status-badge status-badge-completed';
      default:           return 'status-badge status-badge-pending';
    }
  };

  if (loading) return <div>Loading casesheets...</div>;
  if (error)   return <div style={{ color: 'red' }}>Error: {error}</div>;

  return (
    <div className="layout">
      <Sidebar />
      <div className="casesheet-management">
        <h2>Case Sheet Management</h2>

        <div className="table-container">
          <table className="casesheet-table">
            <thead>
              <tr>
                <th>S.No</th>
                <th>Doctor Name</th>
                <th>Patient ID</th>
                <th>Patient Name</th>
                <th>Date of Visit</th>
                <th>Chief Complaint</th>
                <th>Treatment Plan</th>
                <th>Case Sheet</th>
                <th>Prescription</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.length ? rows.map((row) => (
                <tr key={row.caseSheetId}>
                  <td className="cell-sno">{row.sno}</td>
                  <td className="cell-doctor">{row.doctorName}</td>
                  <td className="cell-patient-id">{row.patientId}</td>
                  <td className="cell-patient-name">{row.patientName}</td>
                  <td className="cell-date">{fmtDate(row.dateOfVisit)}</td>
                  <td className="cell-complaint">{row.chiefComplaint || '-'}</td>
                  <td className="cell-treatment">{row.treatmentPlan || '-'}</td>
                  <td className="cell-action">
                    <button className="view-button" type="button"
                      onClick={() => navigate(`/hod-dashboard/patient-management/casesheet?casesheet_id=${row.caseSheetId}`)}>
                      View
                    </button>
                  </td>
                  <td className="cell-action">
                    <button className="view-button" type="button"
                      onClick={() => navigate(`/hod-dashboard/patient-management/prescription/${row.caseSheetId}?mode=view`, { state: { hideDownloadButton: true } })}>
                      View
                    </button>
                  </td>
                  <td className="cell-status">
                    {row.status === 'Pending' ? (
                      <select
                        className="status-dropdown"
                        defaultValue=""
                        onChange={(e) => handleStatusChange(row, e.target.value)}
                      >
                        <option value="">Pending</option>
                        <option value="Approve">Approve</option>
                        <option value="Redo">Redo Request</option>
                      </select>
                    ) : (
                      <span className={getStatusBadgeClass(row.status)}>
                        {row.status === 'Redo Requested' ? 'Redo' : row.status}
                      </span>
                    )}
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={10} className="no-records">No records found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {selectedRedo && (
          <div className="redo-modal-backdrop">
            <div className="redo-modal">
              <h3>Redo Request</h3>
              <p>Please provide a reason for requesting redo:</p>
              <textarea
                value={redoReason}
                onChange={(e) => setRedoReason(e.target.value)}
                rows={6}
                placeholder="Enter the reason for redo request..."
                autoFocus
              />
              <div className="modal-actions">
                <button className="btn btn-cancel" onClick={() => { setSelectedRedo(null); setRedoReason(''); }}>
                  Cancel
                </button>
                <button className="btn btn-submit" onClick={submitRedo} disabled={!redoReason.trim()}>
                  Submit
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Casesheet_Management;
