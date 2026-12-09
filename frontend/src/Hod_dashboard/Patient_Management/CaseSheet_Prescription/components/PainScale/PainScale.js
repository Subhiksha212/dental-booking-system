import React from 'react';
import './PainScale.css';
import painScaleImage from '../../../../../Assets/casesheet_images/pain-scale.jpg';

const PAIN_LEVELS = [0, 2, 4, 6, 8, 10];

function PainScale({ data = '', onChange }) {
  const selectedValue = data === '' || data === null || data === undefined ? '' : Number(data);

  return (
    <div className="section pain-scale">
      <h2 className="section-title">Wong-Baker FACES™ Pain Rating Scale</h2>

      <div className="pain-image-wrapper">
        <img
          src={painScaleImage}
          alt="Wong-Baker FACES Pain Rating Scale"
          className="pain-scale-image"
        />
      </div>

      <div className="pain-radio-row">
        {PAIN_LEVELS.map((level) => (
          <label key={level} className="pain-radio-label">
            <input
              type="radio"
              name="painScale"
              value={level}
              checked={selectedValue === level}
              onChange={() => onChange?.(level)}
            />
            <span className="pain-radio-value">{level}</span>
          </label>
        ))}
      </div>
    </div>
  );
}

export default PainScale;
