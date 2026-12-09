import React from 'react';
import VoiceInput from '../VoiceInput/VoiceInput';
import './TreatmentPlan.css';

const TreatmentPlan = ({ data = '', onChange }) => {
  return (
    <div className="section treatment-plan">
      <h2 className="section-title">Treatment Plan</h2>

      <VoiceInput
        value={data}
        onChange={onChange}
        placeholder="Enter treatment plan..."
      />
    </div>
  );
};

export default TreatmentPlan;