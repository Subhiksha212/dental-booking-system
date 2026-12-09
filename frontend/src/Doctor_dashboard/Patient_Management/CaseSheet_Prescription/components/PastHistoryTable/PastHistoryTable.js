import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { patientManagementPath } from '../../../routes';
import api from '../../../../../utils/api';
import './PastHistoryTable.css';

const formatDate = (val) => {
  if (!val) return '-';
  return String(val).slice(0, 10);
};

const PastHistoryTable = () => {
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const patientId = params.get('patient_id');
  const exclude   = params.get('exclude');

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    if (!patientId) {
      setLoading(false);
      return;
    }

    const query = exclude ? `?exclude=${exclude}` : '';
    api(`/doctor/patients/${patientId}/case-history${query}`)
      .then((json) => {
        if (json.success) setRows(json.data);
        else setLoadError(json.message || 'Failed to load case history');
      })
      .catch(() => setLoadError('Unable to load case history. Please try again.'))
      .finally(() => setLoading(false));
  }, [patientId, exclude]);

  if (loading) return <div className="past-history-empty">Loading case history...</div>;
  if (loadError) return <div className="past-history-empty">{loadError}</div>;
  if (!rows.length) return <div className="past-history-empty">No previous case sheets found for this patient.</div>;

  return (
    <div className="past-history-table-wrapper">
      <div className="past-history-table-scroll">
        <table className="past-history-table">
          <thead>
            <tr>
              <th>S.No</th>
              <th>Date of Visit</th>
              <th>Doctor Name</th>
              <th>Chief Complaint</th>
              <th>Treatment Plan</th>
              <th>Case Sheet</th>
              <th>Prescription</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={row.caseSheetId || index}>
                <td>{index + 1}</td>
                <td>{formatDate(row.dateOfVisit)}</td>
                <td>{row.doctorName || '-'}</td>
                <td>{row.complaint || '-'}</td>
                <td>{row.treatment || '-'}</td>
                <td>
                  {row.caseSheetId ? (
                    <span
                      className="past-history-link"
                      onClick={() => window.open(
                        `${patientManagementPath('casesheet')}?casesheet_id=${row.caseSheetId}&mode=view`, '_blank'
                      )}
                    >
                      Open
                    </span>
                  ) : '-'}
                </td>
                <td>
                  {row.prescriptionId ? (
                    <span
                      className="past-history-link"
                      onClick={() => window.open(
                        `${patientManagementPath(`prescription/${row.prescriptionId}`)}?mode=view`, '_blank'
                      )}
                    >
                      View
                    </span>
                  ) : '-'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default PastHistoryTable;
