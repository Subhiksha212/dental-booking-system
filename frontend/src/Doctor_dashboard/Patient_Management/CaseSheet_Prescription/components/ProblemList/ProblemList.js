import React from 'react';
import VoiceInput from '../VoiceInput/VoiceInput';
import './ProblemList.css';

const ProblemList = ({ data = '', onChange }) => {
  return (
    <div className="section problem-list">
      <h2 className="section-title">Problem List</h2>

      <VoiceInput
        value={data}
        onChange={onChange}
        placeholder="Enter problem list..."
      />
    </div>
  );
};

export default ProblemList;