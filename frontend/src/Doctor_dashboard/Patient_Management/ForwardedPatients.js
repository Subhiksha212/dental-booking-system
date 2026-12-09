import React, { useMemo, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { patientManagementPath } from './routes';
import api from '../../utils/api';

const fmtDate = (dt) => {
  if (!dt) return '-';
  const d = new Date(dt);
  if (isNaN(d)) return dt;
  const dd   = String(d.getDate()).padStart(2, '0');
  const mm   = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
};

function ForwardedPatients() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [forwarded, setForwarded] = useState([]);

  useEffect(() => {
    api('/doctor/forwarded-patients')
      .then((res) => { if (res?.success) setForwarded(res.data || []); })
      .catch((err) => console.error('Error loading forwarded patients:', err));
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return forwarded;
    return forwarded.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.phone.includes(q) ||
        p.patientId.toLowerCase().includes(q)
    );
  }, [search, forwarded]);

  const setRowStatus = (id, status) => {
    setForwarded((prev) => prev.map((row) => (row.id === id ? { ...row, status } : row)));
  };

  const markReviewedIfPending = (p) => {
    if (p.status !== 'Pending') return;
    setRowStatus(p.id, 'Reviewed');
    api(`/doctor/forwarded-patients/${p.id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'Reviewed' }),
    }).catch((err) => console.error('Error marking forward reviewed:', err));
  };

  const openCasesheet = (p) => {
    markReviewedIfPending(p);
    navigate(`${patientManagementPath('casesheet')}?casesheet_id=${p.caseSheetId}&mode=edit`);
  };

  const openPrescription = (p) => {
    markReviewedIfPending(p);
    navigate(`${patientManagementPath(`prescription/${p.caseSheetId}`)}?mode=edit`);
  };

  const markCompleted = (p) => {
    setRowStatus(p.id, 'Completed');
    api(`/doctor/forwarded-patients/${p.id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'Completed' }),
    }).catch((err) => console.error('Error marking forward completed:', err));
  };

  return (
    <div className="patient-table-wrapper">
      <h1 className="pm-page-title">Forwarded Patients</h1>

      <input
        className="search"
        type="text"
        placeholder="Search Forwarded Patient (ID / Name / Phone)"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        aria-label="Search forwarded patients by id name or phone"
      />

      {filtered.length === 0 ? (
        <div className="table-message">No forwarded patients found.</div>
      ) : (
        <div className="pm-table-scroll">
          <table className="pm-table">
            <thead>
              <tr>
                <th>S.No</th>
                <th>Patient ID</th>
                <th>Name</th>
                <th>Phone</th>
                <th>Chief Complaint</th>
                <th>Forwarded Date</th>
                <th>Forwarded By</th>
                <th>Reason</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p, index) => (
                <tr key={p.id}>
                  <td>{index + 1}</td>
                  <td className="patient-id">{p.patientId}</td>
                  <td className="pm-name">{p.name}</td>
                  <td>{p.phone}</td>
                  <td className="pm-complaint">{p.chiefComplaint}</td>
                  <td>{fmtDate(p.forwardedDate)}</td>
                  <td className="pm-forwarded-by">{p.forwardedBy}</td>
                  <td className="pm-reason">{p.reason}</td>
                  <td>
                    <span className={`pm-status pm-status-${p.status.toLowerCase()}`}>
                      {p.status}
                    </span>
                  </td>
                  <td>
                    {p.caseSheetId ? (
                      <div className="pm-action-btns">
                        <button className="pm-view-btn" onClick={() => openCasesheet(p)}>
                          Casesheet
                        </button>
                        <button className="pm-view-btn" onClick={() => openPrescription(p)}>
                          Prescription
                        </button>
                        {p.status === 'Reviewed' && (
                          <button className="pm-view-btn" onClick={() => markCompleted(p)}>
                            Mark Completed
                          </button>
                        )}
                      </div>
                    ) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default ForwardedPatients;
