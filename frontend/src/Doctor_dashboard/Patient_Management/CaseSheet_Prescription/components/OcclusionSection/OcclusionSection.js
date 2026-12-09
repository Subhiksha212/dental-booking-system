import React from 'react';
import VoiceInput from '../VoiceInput/VoiceInput';
import './OcclusionSection.css';

const OcclusionSection = ({ data = '', onChange }) => {
  return (
    <div className="section occlusion-section">
      <h2 className="section-title">Occlusion</h2>
      <VoiceInput
        value={data}
        onChange={onChange}
        placeholder="Enter occlusion details..."
      />
    </div>
  );
};

export default OcclusionSection;