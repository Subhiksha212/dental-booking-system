import React, { useMemo } from 'react';
import '../reschedule.css';


// =====================
// UTILITY FUNCTIONS
// =====================

const formatUserData = (user) => {
  if (!user) {
    return {
      name: 'N/A',
      email: 'N/A',
      id: 'N/A',
      age: 'N/A',
      gender: 'N/A',
    };
  }

    // Construct name from firstName/lastName if name is not available
  const name = user.name || 
               (user.firstName && user.lastName 
                 ? `${user.firstName} ${user.lastName}` 
                 : user.firstName || 'N/A');

    let current_year=new Date().getFullYear()
    let birthYear = new Date(user.dob).getFullYear()
    let age=current_year-birthYear
    age=String(age)
  return {
  name: name,
  email: user.email || 'N/A',
  id: user.id || 'N/A',
  age: age||'N/A',
  gender: user.gender || 'N/A',
  phone: user.phone || 'N/A',
};
};

// =====================
// INFO ITEM COMPONENT
// =====================
function InfoItem({ label, value }) {
  return (
    <div className="info-item">
      <span className="info-label">{label}</span>
      <span className="info-colon">:</span>
      <span className="info-value">{value}</span>
    </div>
  );
}
// =====================
// PATIENT INFO COMPONENT
// =====================
function PatientInfo({ user }) {
  const formattedUser = useMemo(() => formatUserData(user), [user]);

  return (
    <div className="patient-info-section">
      <h2>Patient Information</h2>

      <div className="patient-info-card">
        <div className="patient-info-primary">
  <InfoItem label="Patient Name" value={formattedUser.name} />
  <InfoItem label="Patient ID" value={formattedUser.id} />
  <InfoItem label="Age" value={formattedUser.age} />
        </div>

       <div className="patient-info-secondary">
  <InfoItem label="Gender" value={formattedUser.gender} />
  <InfoItem label="Email" value={formattedUser.email} />
  <InfoItem label="Phone Number" value={formattedUser.phone} />
      </div>
      </div>
    </div>
  );
}

export default PatientInfo;