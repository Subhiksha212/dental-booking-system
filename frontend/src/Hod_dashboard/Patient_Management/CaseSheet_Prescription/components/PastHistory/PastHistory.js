import React from 'react';
import VoiceInput from '../VoiceInput/VoiceInput';
import HospitalizationSection from '../HospitalizationSection/HospitalizationSection';
import SurgerySection from '../SurgerySection/SurgerySection';
import './PastHistory.css';

const DISEASES = [
  'HTN',
  'CAD',
  'DM',
  'COPD',
  'APD',
  'Seizure Disorder',
  'CKD',
  'Thyroid Disorder',
  'Others',
];

function PastHistory({
  diseases = {},
  otherDisease = '',
  onDiseaseChange,
  onOtherDiseaseChange,
  hasPreviousHospitalization = '',
  hasPreviousSurgery = '',
  hospitalizations = [],
  surgeries = [],
  onHospitalizationChange,
  onSurgeryChange,
  onFieldChange,
}) {
  const showOthersInput = Boolean(diseases.Others);

  return (
    <div className="section past-history">
      <h2 className="section-title">Past History</h2>

      <div className="disease-grid">
        {DISEASES.map((disease) => (
          <label key={disease} className="checkbox-label">
            <input
              type="checkbox"
              checked={Boolean(diseases[disease])}
              onChange={(e) => onDiseaseChange?.(disease, e.target.checked)}
            />
            {disease}
          </label>
        ))}
      </div>

      {showOthersInput && (
        <div className="other-disease-box">
          <label>Others (Specify)</label>
          <VoiceInput
            value={otherDisease}
            onChange={onOtherDiseaseChange}
            placeholder="Enter disease"
          />
        </div>
      )}

      <div className="sub-section">
        <h3 className="sub-title">Previous Hospitalization</h3>

        <div className="radio-group">
          <label className="radio-label">
            <input
              type="radio"
              name="prevHosp"
              value="Yes"
              checked={hasPreviousHospitalization === 'Yes'}
              onChange={(e) => onFieldChange?.('hasPreviousHospitalization', e.target.value)}
            />
            Yes
          </label>

          <label className="radio-label">
            <input
              type="radio"
              name="prevHosp"
              value="No"
              checked={hasPreviousHospitalization === 'No'}
              onChange={(e) => onFieldChange?.('hasPreviousHospitalization', e.target.value)}
            />
            No
          </label>
        </div>

        {hasPreviousHospitalization === 'Yes' && (
          <HospitalizationSection
            hospitalizations={hospitalizations}
            onChange={onHospitalizationChange}
          />
        )}
      </div>

      <div className="sub-section">
        <h3 className="sub-title">Previous Surgery Undergone</h3>

        <div className="radio-group">
          <label className="radio-label">
            <input
              type="radio"
              name="prevSurg"
              value="Yes"
              checked={hasPreviousSurgery === 'Yes'}
              onChange={(e) => onFieldChange?.('hasPreviousSurgery', e.target.value)}
            />
            Yes
          </label>

          <label className="radio-label">
            <input
              type="radio"
              name="prevSurg"
              value="No"
              checked={hasPreviousSurgery === 'No'}
              onChange={(e) => onFieldChange?.('hasPreviousSurgery', e.target.value)}
            />
            No
          </label>
        </div>

        {hasPreviousSurgery === 'Yes' && (
          <SurgerySection surgeries={surgeries} onChange={onSurgeryChange} />
        )}
      </div>
    </div>
  );
}

export default PastHistory;