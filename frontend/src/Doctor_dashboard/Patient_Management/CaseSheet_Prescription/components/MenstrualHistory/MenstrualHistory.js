import React from 'react';
import './MenstrualHistory.css';

function MenstrualHistory({ data = {}, onChange }) {
  return (
    <div className="section menstrual-history">
      <h2 className="section-title">Menstrual History (Female Only)</h2>

      <div className="menstrual-grid">
        <div className="form-group">
          <label>Menstrual Cycle</label>
          <div className="radio-group">
            <label className="radio-label">
              <input
                type="radio"
                name="menstrualType"
                value="Normal"
                checked={data.type === 'Normal'}
                onChange={(e) => onChange('type', e.target.value)}
              />
              Normal
            </label>

            <label className="radio-label">
              <input
                type="radio"
                name="menstrualType"
                value="Abnormal"
                checked={data.type === 'Abnormal'}
                onChange={(e) => onChange('type', e.target.value)}
              />
              Abnormal
            </label>
          </div>
        </div>

        <div className="form-group">
          <label>LMP (Last Menstrual Period)</label>
          <input
            type="date"
            value={data.lmpDate || ''}
            onChange={(e) => onChange('lmpDate', e.target.value)}
          />
        </div>
      </div>
    </div>
  );
}

export default MenstrualHistory;