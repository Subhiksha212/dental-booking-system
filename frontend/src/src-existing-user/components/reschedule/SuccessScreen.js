import React, { useEffect } from 'react';
import '../reschedule.css';

// =====================
// CONSTANTS
// =====================

const SUCCESS_MESSAGES = {
  title: 'Appointment Request Submitted Successfully',
  notePoints: [
    'The doctor will review and approve your appointment soon.',
    'Once your appointment is confirmed, you’ll receive a notification in the patient portal and via email',
    'Check your email for appointment details',
    'Contact us if you have any questions',
  ],
};

// =====================
// SUCCESS SCREEN COMPONENT
// =====================

function SuccessScreen({ onDone }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      if (onDone) {
        onDone();
      }
    }, 5000);

    return () => clearTimeout(timer);
  }, [onDone]);

  return (
    <div className="book-appointment-container">
      <div className="main-content">
        <div className="success-screen">
          <div className="success-container">
            <div className="success-icon" role="img" aria-label="Success">
              ✓
            </div>

            <h2>{SUCCESS_MESSAGES.title}</h2>

            <div
              style={{
                marginTop: '25px',
                padding: '20px',
                backgroundColor: '#e8f5e9',
                borderRadius: '8px',
                textAlign: 'left',
              }}
            >
              <p
                style={{
                  margin: '0 0 14px 0',
                  fontWeight: '600',
                  color: '#2e7d32',
                }}
              >
                Note:
              </p>

              <ul
                style={{
                  margin: 0,
                  paddingLeft: '22px',
                  color: '#2e7d32',
                  lineHeight: '1.7',
                }}
              >
                {SUCCESS_MESSAGES.notePoints.map((point, index) => (
                  <li
                    key={index}
                    style={{
                      marginBottom: '10px',
                      fontSize: '14px',
                    }}
                  >
                    {point}
                  </li>
                ))}
              </ul>
            </div>

            <div
              style={{
                marginTop: '35px',
                display: 'flex',
                justifyContent: 'center',
              }}
            >
              <button
                className="btn btn-primary"
                onClick={() => {
                  if (onDone) {
                    onDone();
                  }
                }}
              >
                Go to Home
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default SuccessScreen;