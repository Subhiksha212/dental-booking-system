import React from 'react';
import VoiceInput from '../VoiceInput/VoiceInput';
import './FinalDiagnosis.css';

const FinalDiagnosis = ({ data = '', onChange }) => {
  return (
    <div className="section final-diagnosis">
      <h2 className="section-title">Final Diagnosis</h2>

      <VoiceInput
        value={data}
        onChange={onChange}
        placeholder="Enter final diagnosis..."
      />
    </div>
  );
};

export default FinalDiagnosis;