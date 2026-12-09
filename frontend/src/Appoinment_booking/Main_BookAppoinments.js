import React, { useState, useEffect } from 'react';
import './Main_BookAppoinments.css';
import BookAppoinment from './BookAppoinment';
import { API_ORIGIN, authHeaders } from '../utils/api';

function Main_BookAppoinments() {
  const [loggedInUser, setLoggedInUser] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const patientId = localStorage.getItem('patientId'); // SRMDH format
    if (!patientId) { setError('Please log in first to book an appointment.'); return; }

    fetch(`${API_ORIGIN}/api/patients/by-patient-id/${patientId}`, {
      headers: authHeaders(),
    })
      .then(res => res.json())
      .then(data => {
        if (!data.success) throw new Error(data.message || 'Patient not found');
        setLoggedInUser({
          id: data.id,
          patientId: data.patient_id,
          firstName: data.first_name || '',
          lastName: data.last_name || '',
          email: data.email || '',
          phone: data.phone || '',
          dob: data.dob || '',
          gender: data.gender || '',
        });
      })
      .catch(err => setError('Failed to load patient data: ' + err.message));
  }, []);


  return (
    <div className="Main_BookAppoinments">
      {error && (
        <div className="error-banner">
          <p>{error}</p>
          <button onClick={() => setError(null)}>Dismiss</button>
        </div>
      )}
      {loggedInUser ? (
        <BookAppoinment user={loggedInUser} />
      ) : (
        <div className="no-user">
          <p>Please log in first to book an appointment.</p>
        </div>
      )}
    </div>
  );
}

export default Main_BookAppoinments;