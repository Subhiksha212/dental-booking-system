import React from 'react';
import VoiceInput from '../VoiceInput/VoiceInput';
import './AllergySection.css';

function AllergySection({ data = {}, onChange }) {
  const hasAllergy = data?.hasAllergy || '';
  const details = data?.details || '';

  return (
    <div className="section allergy-section">
      <h2 className="section-title">
        Allergy History <span className="required">*</span>
      </h2>

      <div className="radio-group">
        <label className="radio-label">
          <input
            type="radio"
            name="allergy"
            value="Yes"
            checked={hasAllergy === 'Yes'}
            onChange={(e) => onChange?.('hasAllergy', e.target.value)}
          />
          Yes
        </label>

        <label className="radio-label">
          <input
            type="radio"
            name="allergy"
            value="No"
            checked={hasAllergy === 'No'}
            onChange={(e) => {
              onChange?.('hasAllergy', e.target.value);
              onChange?.('details', '');
            }}
          />
          No
        </label>

        <label className="radio-label">
          <input
            type="radio"
            name="allergy"
            value="Not Known"
            checked={hasAllergy === 'Not Known'}
            onChange={(e) => {
              onChange?.('hasAllergy', e.target.value);
              onChange?.('details', '');
            }}
          />
          Not Known
        </label>
      </div>

      {hasAllergy === 'Yes' && (
        <div className="allergy-details">
          <label>If Yes, provide allergy details:</label>
          <VoiceInput
            value={details}
            onChange={(text) => onChange?.('details', text)}
            placeholder="Describe allergies..."
          />
        </div>
      )}
    </div>
  );
}

export default AllergySection;