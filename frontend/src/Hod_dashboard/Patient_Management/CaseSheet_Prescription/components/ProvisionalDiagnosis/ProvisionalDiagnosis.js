import React from 'react';
import VoiceInput from '../VoiceInput/VoiceInput';
import './ProvisionalDiagnosis.css';

const ProvisionalDiagnosis = ({ data = '', onChange }) => {
  return (
    <div className="section provisional-diagnosis">
      <h2 className="section-title">Provisional Diagnosis</h2>
      <VoiceInput
        value={data}
        onChange={onChange}
        placeholder="Enter provisional diagnosis..."
      />
    </div>
  );
};

export default ProvisionalDiagnosis;