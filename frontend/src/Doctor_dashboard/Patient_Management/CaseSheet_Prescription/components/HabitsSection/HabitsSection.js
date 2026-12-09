import React from 'react';
import VoiceInput from '../VoiceInput/VoiceInput';
import './HabitsSection.css';

function HabitsSection({ data = '', onChange }) {
  return (
    <div className="section habits-section">
      <h2 className="section-title">Habits</h2>

      <VoiceInput
        value={data}
        onChange={onChange}
        placeholder="Enter habits (e.g., smoking, tobacco chewing, bruxism)..."
      />
    </div>
  );
}

export default HabitsSection;