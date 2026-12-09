import React from 'react';
import VoiceInput from '../VoiceInput/VoiceInput';
import './PresentComplaints.css';

function PresentComplaints({ data = '', onChange }) {
  return (
    <div className="section present-complaints">
      <h2 className="section-title">Present Complaints</h2>
      <p className="complaints-description">
        If pain is present, please describe location, character, score etc.
      </p>

      <VoiceInput
        value={data}
        onChange={onChange}
        placeholder="Enter present complaints..."
      />
    </div>
  );
}

export default PresentComplaints;