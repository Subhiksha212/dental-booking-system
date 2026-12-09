import React from 'react';
import VoiceInput from '../VoiceInput/VoiceInput';
import './InvestigationsSection.css';

const InvestigationsSection = ({ data = '', onChange }) => {
  return (
    <div className="section investigations-section">
      <h2 className="section-title">Investigations</h2>

      <VoiceInput
        value={data}
        onChange={onChange}
        placeholder="Enter investigations..."
      />
    </div>
  );
};

export default InvestigationsSection;