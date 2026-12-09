import React from 'react';
import VoiceInput from '../VoiceInput/VoiceInput';
import './PeriodontalStatus.css';

const PeriodontalStatus = ({ data = '', onChange }) => {
  return (
    <div className="section periodontal-status">
      <h2 className="section-title">Periodontal Status</h2>
      <VoiceInput
        value={data}
        onChange={onChange}
        placeholder="Enter periodontal status..."
      />
    </div>
  );
};

export default PeriodontalStatus;