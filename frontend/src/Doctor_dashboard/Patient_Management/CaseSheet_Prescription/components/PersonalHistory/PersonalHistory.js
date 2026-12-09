import React from 'react';
import VoiceInput from '../VoiceInput/VoiceInput';
import './PersonalHistory.css';

const OPTIONS = ['Smoking', 'Tobacco', 'Alcohol', 'Drug Abuse', 'Others'];

function PersonalHistory({
  data = [],
  otherHabit = '',
  onChange,
  onOtherHabitChange,
}) {
  const handleToggle = (option) => {
    if (data.includes(option)) {
      const updated = data.filter((item) => item !== option);
      onChange?.(updated);

      if (option === 'Others') {
        onOtherHabitChange?.('');
      }
      return;
    }

    onChange?.([...data, option]);
  };

  const showOthersInput = data.includes('Others');

  return (
    <div className="section personal-history">
      <h2 className="section-title">Personal History</h2>

      <div className="checkbox-group">
        {OPTIONS.map((option) => (
          <div key={option} className="checkbox-item">
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={data.includes(option)}
                onChange={() => handleToggle(option)}
              />
              {option}
            </label>
          </div>
        ))}
      </div>

      {showOthersInput && (
        <div className="other-habit-box">
          <label>Others (Specify)</label>
          <VoiceInput
            value={otherHabit}
            onChange={onOtherHabitChange}
            placeholder="Specify Other History..."
          />
        </div>
      )}
    </div>
  );
}

export default PersonalHistory;