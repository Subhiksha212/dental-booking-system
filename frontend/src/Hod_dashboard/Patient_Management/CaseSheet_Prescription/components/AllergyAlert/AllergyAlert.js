import React from 'react';
import './AllergyAlert.css';

function AllergyAlert({ allergy = {} }) {
  const hasAllergy = allergy?.hasAllergy === 'Yes';
  const details = (allergy?.details || '').trim();

  if (!hasAllergy || !details) return null;

  return (
    <div className="allergy-alert-banner" role="alert" aria-live="polite">
      <span className="allergy-alert-icon">⚠</span>
      <span className="allergy-alert-text">
        <strong>Allergy Alert:</strong> {details}
      </span>
    </div>
  );
}

export default AllergyAlert;