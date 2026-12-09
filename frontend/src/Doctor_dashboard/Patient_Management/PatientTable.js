import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { patientManagementPath } from './routes';
import api from '../../utils/api';

const formatTime = (t) => {
  if (!t) return '-';
  const [h, m] = t.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour = h % 12 || 12;
  return `${String(hour).padStart(2, '0')}:${String(m).padStart(2, '0')} ${period}`;
};

const fmtDate = (dt) => {
  if (!dt) return '-';
  const d = new Date(dt);
  if (isNaN(d)) return dt;
  const dd   = String(d.getDate()).padStart(2, '0');
  const mm   = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
};

const STATUS_ORDER = { Scheduled: 0, Completed: 1 };

function PatientTable() {
  const [patients, setPatients]   = useState([]);
  const [search, setSearch]       = useState('');
  const [loading, setLoading]     = useState(true);
  const [loadError, setLoadError] = useState('');

  const navigate = useNavigate();

  useEffect(() => {
    api('/doctor/patients')
      .then((json) => {
        if (json.success) setPatients(json.data);
        else setLoadError(json.message || 'Failed to load');
      })
      .catch((err) => setLoadError(err.message || 'Unknown error'))
      .finally(() => setLoading(false));
  }, []);

  const filteredPatients = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = q
      ? patients.filter((p) => {
          const fullName = `${p.firstName || ''} ${p.lastName || ''}`.toLowerCase();
          return (
            fullName.includes(q) ||
            String(p.phone || '').includes(q) ||
            String(p.patientId).includes(q)
          );
        })
      : patients;
    return [...list].sort(
      (a, b) => (STATUS_ORDER[a.status] ?? 0) - (STATUS_ORDER[b.status] ?? 0)
    );
  }, [patients, search]);

  const openCaseSheet = (p) => {
    navigate(
      `${patientManagementPath('casesheet')}?patient_id=${p.patientDbId}&appointment_id=${p.appointmentId}`
    );
  };

  return (
    <div className="patient-table-wrapper">
      <h1 className="pm-page-title">New Patients</h1>

      <input
        className="search"
        type="text"
        placeholder="Search Patient (ID / Name / Phone)"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        aria-label="Search patients by id name or phone"
      />

      {loading ? (
        <div className="table-message">Loading patients...</div>
      ) : loadError ? (
        <div className="table-message table-error">{loadError}</div>
      ) : filteredPatients.length === 0 ? (
        <div className="table-message">No patients scheduled for today.</div>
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
                <th>Date</th>
                <th>Time Slot</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredPatients.map((p, index) => (
                <tr key={p.appointmentId}>
                  <td>{index + 1}</td>
                  <td
                    className="patient-id"
                    onClick={() => openCaseSheet(p)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openCaseSheet(p); }
                    }}
                    role="button"
                    tabIndex={0}
                    title="Open Case Sheet"
                  >
                    {p.patientId}
                  </td>
                  <td className="pm-name">{p.firstName} {p.lastName}</td>
                  <td>{p.phone || '-'}</td>
                  <td className="pm-complaint">{p.chiefComplaint || '-'}</td>
                  <td>{fmtDate(p.appointmentDate)}</td>
                  <td>{formatTime(p.timeSlot)}</td>
                  <td>
                    <span className={`pm-status pm-status-${(p.status || '').toLowerCase().replace(/ /g, '-')}`}>
                      {p.status}
                    </span>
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

export default PatientTable;
