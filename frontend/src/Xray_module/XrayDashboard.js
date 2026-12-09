import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { API_ORIGIN } from '../utils/api';
import './xray.css';

export default function XrayDashboard() {
  const navigate = useNavigate();

  const [searchInput, setSearchInput] = useState('');
  const [patientData, setPatientData] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [selectedAppointment, setSelectedAppointment] = useState('');

  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleLogout = () => {
    localStorage.removeItem('authToken');
    localStorage.removeItem('userRole');
    navigate('/login');
  };

  const handleReset = () => {
    setSearchInput('');
    setPatientData(null);
    setAppointments([]);
    setSelectedAppointment('');
    setFile(null);
    setPreview(null);
    setError('');
    setSuccess('');
  };

  const fetchPatientData = async () => {
    const q = searchInput.trim();
    if (!q) { setError('Please enter a Patient ID, Appointment ID, or Phone Number.'); return; }
    setError(''); setSuccess(''); setLoading(true);

    try {
      const res = await fetch(`${API_ORIGIN}/api/xrays/patient-info/search?q=${encodeURIComponent(q)}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('authToken')}` },
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.message || data.error || 'Failed to fetch patient.');

      setPatientData(data.patient);
      setAppointments(data.appointments || []);
      setSelectedAppointment(data.matchedAppointmentId || (data.appointments?.[0]?.id ?? ''));
    } catch (err) {
      setError(err.message);
      setPatientData(null);
      setAppointments([]);
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e) => {
    const selected = e.target.files[0];
    if (!selected) return;
    setFile(selected);
    setPreview(URL.createObjectURL(selected));
  };

  const handleUpload = async () => {
    if (!patientData) return setError('Please fetch patient details first.');
    if (!file) return setError('Please select an X-ray image.');
    setLoading(true); setError(''); setSuccess('');

    const formData = new FormData();
    formData.append('xray', file);
    formData.append('patientId', patientData.id);
    if (selectedAppointment) formData.append('appointmentId', selectedAppointment);

    try {
      const res = await fetch(`${API_ORIGIN}/api/xrays/upload`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${localStorage.getItem('authToken')}` },
        body: formData,
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error || 'Upload failed');
      setSuccess('X-ray uploaded successfully!');
      setFile(null);
      setPreview(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="xray-dashboard-clean">
      <div className="xray-top-right-bar">
        <button className="xray-logout-btn" onClick={handleLogout}>Logout</button>
      </div>

      <div className="xray-panel">
        <h2>Patient X-Ray Upload</h2>

        <div className="patient-search-container">
          <div className="search-field-group">
            <label htmlFor="search-input">Patient ID / Appointment ID / Phone Number</label>
            <input
              id="search-input"
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') fetchPatientData(); }}
              placeholder="Search..."
            />
          </div>
          <button type="button" onClick={fetchPatientData} disabled={loading} className="fetch-btn">
            {loading ? 'Fetching...' : 'Fetch Details'}
          </button>
        </div>

        {error && <div className="xray-error">{error}</div>}
        {success && <div className="xray-message">{success}</div>}

        {patientData && (
          <div style={{ marginTop: '20px' }}>
            <div className="xray-patient-details">
              <span><b>Patient Name</b>{patientData.name}</span>
              <span><b>Patient ID</b>{patientData.patient_id}</span>
              <span><b>Phone</b>{patientData.phone}</span>
              <span><b>Age / Gender</b>{patientData.age} / {patientData.gender}</span>
            </div>

            <label htmlFor="appt-select" style={{ display: 'block', margin: '16px 0 6px', fontWeight: 600 }}>
              Appointment (Optional)
            </label>
            <select id="appt-select" value={selectedAppointment} onChange={(e) => setSelectedAppointment(e.target.value)}>
              <option value="">-- No specific appointment --</option>
              {appointments.map(a => (
                <option key={a.id} value={a.id}>
                  ID: {a.id} | {new Date(a.appointment_date).toLocaleDateString()} | {a.appointment_time}
                </option>
              ))}
            </select>

            <label htmlFor="xray-file" style={{ display: 'block', margin: '20px 0 6px', fontWeight: 600 }}>
              Select X-Ray Image
            </label>
            <input id="xray-file" type="file" accept="image/*" onChange={handleFileChange} />

            {preview && <img src={preview} alt="X-Ray Preview" className="xray-preview" />}

            <button type="button" onClick={handleUpload} disabled={loading || !file} style={{ marginTop: '25px' }}>
              {loading ? 'Uploading...' : 'Upload X-Ray'}
            </button>

            <button type="button" className="xray-back-btn" onClick={handleReset}>
              ← Search Another Patient
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
