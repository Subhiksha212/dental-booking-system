import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './CaseSheetManagement.css';
import DoctorSidebar from '../components/DoctorSidebar';
import '../styles/DoctorHome.css';
import api from '../../utils/api';

const STATUS_ORDER = { Redo: 0, Waiting: 1, Approved: 2, Completed: 3 };

const fmtDate = (dt) => {
  if (!dt) return '-';
  const d = new Date(dt);
  if (isNaN(d)) return dt;
  const dd   = String(d.getDate()).padStart(2, '0');
  const mm   = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
};

const CaseSheetManagement = () => {
  const [doctorCaseSheets, setDoctorCaseSheets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 1 });
  const [selectedRedoData, setSelectedRedoData] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    setLoading(true);
    api(`/doctor/casesheets?page=${page}&limit=20`)
      .then((json) => {
        if (json.success) {
          const sorted = [...json.data].sort(
            (a, b) => (STATUS_ORDER[a.status] ?? 99) - (STATUS_ORDER[b.status] ?? 99)
          );
          setDoctorCaseSheets(sorted);
          if (json.pagination) setPagination(json.pagination);
        }
        setLoading(false);
      })
      .catch((err) => { console.error('Error fetching casesheets:', err); setLoading(false); });
  }, [page]);

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'Waiting':  return 'status-badge status-waiting';
      case 'Approved': return 'status-badge status-approved';
      case 'Redo':     return 'status-badge status-redo';
      default:         return 'status-badge';
    }
  };

  const closeModal = () => setSelectedRedoData(null);

  if (loading) {
    return (
      <div className="layout">
        <DoctorSidebar />
        <div className="dashboard">
          <div className="doctor-case-sheet-container">
            <div className="loading">Loading...</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="layout">
      <DoctorSidebar />
      <div className="dashboard">
        <div className="doctor-case-sheet-container">
          <div className="case-sheet-header">
            <h1>Doctor Case Sheet Management</h1>
          </div>

          <div className="table-wrapper">
            <table className="case-sheet-table">
              <thead>
                <tr>
                  <th>S.No</th>
                  <th>Doctor Name</th>
                  <th>Patient ID</th>
                  <th>Patient Name</th>
                  <th>Date of Visit</th>
                  <th>Chief Complaint</th>
                  <th>Treatment Plan</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {doctorCaseSheets.length > 0 ? (
                  doctorCaseSheets.map((row, index) => (
                    <tr key={row.id} className="table-row">
                      <td className="cell-sno">{row.sno || index + 1}</td>
                      <td className="cell-doctor">{row.doctorName}</td>
                      <td
                        className="cell-patient-id"
                        style={{ cursor: 'pointer', color: '#1a73e8', textDecoration: 'underline' }}
                        onClick={() => navigate(`/doctor-dashboard/patient-management/casesheet?casesheet_id=${row.id}${row.status === 'Redo' ? '&mode=edit' : ''}`)}
                        title={row.status === 'Redo' ? 'Edit Case Sheet' : 'View Case Sheet'}
                      >
                        {row.patientId}
                      </td>
                      <td className="cell-patient-name">{row.patientName}</td>
                      <td className="cell-date">{fmtDate(row.dateOfVisit)}</td>
                      <td className="cell-complaint">{row.chiefComplaint}</td>
                      <td className="cell-treatment">{row.treatmentPlan || '-'}</td>
                      <td className="cell-status">
                        {row.status === 'Redo' ? (
                          <span
                            className={getStatusBadgeClass(row.status)}
                            onClick={() => setSelectedRedoData(row)}
                            style={{ cursor: 'pointer' }}
                          >
                            {row.status}
                          </span>
                        ) : (
                          <span className={getStatusBadgeClass(row.status)}>
                            {row.status}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="8" className="text-center no-records">No data available</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {pagination.totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '12px', marginTop: '16px' }}>
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </button>
              <span>Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)</span>
              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
              >
                Next
              </button>
            </div>
          )}

          {selectedRedoData && (
            <div className="casesheet-modal-backdrop" onClick={closeModal}>
              <div className="casesheet-modal-content" onClick={(e) => e.stopPropagation()}>
                <div className="casesheet-modal-header">
                  <h2>Redo Request</h2>
                </div>
                <div className="casesheet-modal-body">
                  <div className="casesheet-redo-reason">
                    <p>{selectedRedoData.redoReason || 'No reason provided.'}</p>
                  </div>
                </div>
                <div className="casesheet-modal-footer">
                  <button className="casesheet-close-button" onClick={closeModal}>Close</button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CaseSheetManagement;
