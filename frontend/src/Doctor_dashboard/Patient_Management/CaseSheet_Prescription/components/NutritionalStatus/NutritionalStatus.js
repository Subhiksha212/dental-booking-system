import React from 'react';
import './NutritionalStatus.css';

const OPTIONS = ['Adequate', 'Underweight', 'Overweight'];

function NutritionalStatus({ data = '', onChange }) {
  return (
    <div className="section nutritional-status">
      <h2 className="section-title">Nutritional Screening</h2>

      <div className="radio-group">
        {OPTIONS.map((option) => (
          <label key={option} className="radio-label">
            <input
              type="radio"
              name="nutritionalStatus"
              value={option}
              checked={data === option}
              onChange={(e) => onChange?.(e.target.value)}
            />
            {option}
          </label>
        ))}
      </div>
    </div>
  );
}

export default NutritionalStatus;