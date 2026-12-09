import React from 'react';
import './HospitalizationSection.css';

const emptyEntry = {
  hospitalName: '',
  purpose: '',
  treatmentdone: '',
};

function HospitalizationSection({ hospitalizations = [], onChange }) {
  const addEntry = () => {
    onChange?.([...hospitalizations, { ...emptyEntry }]);
  };

  const removeEntry = (index) => {
    onChange?.(hospitalizations.filter((_, i) => i !== index));
  };

  const updateEntry = (index, field, value) => {
    const updated = hospitalizations.map((entry, i) =>
      i === index ? { ...entry, [field]: value } : entry
    );
    onChange?.(updated);
  };

  return (
    <div className="section hospitalization-section">
      <h2 className="section-title">Hospitalization Details</h2>

      {hospitalizations.length === 0 && (
        <p className="empty-text">No hospitalizations added yet.</p>
      )}

      {hospitalizations.map((entry, index) => (
        <div key={index} className="entry-card">
          <div className="entry-header">
            <span className="entry-number">Hospitalization #{index + 1}</span>
            {onChange && (
              <button
                type="button"
                className="delete-btn"
                onClick={() => removeEntry(index)}
              >
                − Remove
              </button>
            )}
          </div>

          <div className="entry-grid">
            <div className="form-group">
              <label>Hospital Name</label>
              <input
                type="text"
                placeholder="Hospital name"
                value={entry.hospitalName || ''}
                onChange={(e) => updateEntry(index, 'hospitalName', e.target.value)}
              />
            </div>

            <div className="form-group">
              <label>Purpose</label>
              <input
                type="text"
                placeholder="Purpose of hospitalization"
                value={entry.purpose || ''}
                onChange={(e) => updateEntry(index, 'purpose', e.target.value)}
              />
            </div>

            <div className="form-group full-width">
              <label>Treatment Details</label>
              <input
                type="text"
                placeholder="Treatment Details"
                value={entry.treatmentdone || ''}
                onChange={(e) => updateEntry(index, 'treatmentdone', e.target.value)}
              />
            </div>
          </div>
        </div>
      ))}

      {onChange && (
        <button type="button" className="add-btn" onClick={addEntry}>
          + Add Hospitalization
        </button>
      )}
    </div>
  );
}

export default HospitalizationSection;