import React from 'react';
import VoiceInput from '../VoiceInput/VoiceInput';
import './DentalHistory.css';

function DentalHistory({ data = '', onChange }) {
  return (
    <div className="section dental-history">
      <h2 className="section-title">Dental History</h2>

      <VoiceInput
        value={data}
        onChange={onChange}
        placeholder="Enter dental history..."
      />
    </div>
  );
}

export default DentalHistory;