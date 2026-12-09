import React from 'react';
import '../../reschedule.css';
// =====================
// UTILITY FUNCTIONS
// =====================

const formatDateDisplay = (inputDate) => {
  if (!inputDate) return '';

  const date = new Date(inputDate + 'T00:00:00');

  const dayName = date.toLocaleDateString('en-GB', { weekday: 'short' });
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();

  return `${dayName}, ${day}-${month}-${year}`;
};

const getCustomComplaint = (complaints) => {
  if (!complaints) return null;
  const customComplaint = complaints.find((c) =>
    c.startsWith('Other: ')
  );
  return customComplaint
    ? customComplaint.replace('Other: ', '')
    : null;
};

const getStandardComplaints = (complaints) => {
  if (!complaints) return [];
  return complaints.filter((c) => !c.startsWith('Other: '));
};

// =====================
// COMPONENT
// =====================

function ConfirmationStep({ user, date, slot, complaints }) {
  const formattedDate = formatDateDisplay(date);
  const standardComplaints = getStandardComplaints(complaints);
  const customComplaint = getCustomComplaint(complaints);
  
  // Construct name from firstName/lastName if name is not available
  const displayName = user?.name || 
                     (user?.firstName && user?.lastName 
                       ? `${user.firstName} ${user.lastName}` 
                       : user?.firstName || 'N/A');

  return (
    <div className="form-step">
      <h3>Verify Booking Details</h3>

      <p className="step-description">
        Please review your appointment details carefully before confirming.
      </p>

      <div className="confirmation-card">
        <div className="confirmation-grid">

          {/* LEFT COLUMN */}
          <div className="confirmation-column">
            <div className="confirmation-item">
              <label>PATIENT NAME</label>
              <p>{displayName}</p>
            </div>

            <div className="confirmation-item">
              <label>PATIENT ID</label>
              <p>{user?.id || 'N/A'}</p>
            </div>

            <div className="confirmation-item">
              <label>COMPLAINTS</label>

              {standardComplaints.length > 0 && (
                <ul style={{ marginTop: '8px', paddingLeft: '20px' }}>
                  {standardComplaints.map((complaint) => (
                    <li key={complaint} style={{ marginBottom: '6px' }}>
                      {complaint}
                    </li>
                  ))}
                </ul>
              )}

              {customComplaint && (
                <div style={{ fontSize: '16px', display: 'flex', alignItems: 'center' }}>
  <span style={{ fontSize: '18px', marginRight: '6px' }}>•</span>
  <span>
    <strong>Other:</strong> {customComplaint}
  </span>
</div>
              )}

              {(!complaints || complaints.length === 0) && (
                <p style={{ color: '#999', fontStyle: 'italic' }}>
                  No complaints selected
                </p>
              )}
            </div>
          </div>

          {/* RIGHT COLUMN */}
          <div className="confirmation-column">
            <div className="confirmation-item">
              <label>APPOINTMENT DATE</label>
              <p>{formattedDate || 'N/A'}</p>
            </div>

            <div className="confirmation-item">
              <label>TIME SLOT</label>
              <p>{slot || 'N/A'}</p>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

export default ConfirmationStep;