import React from 'react';
import './SurgerySection.css';

const emptyEntry = {
  surgeryName: '',
  ageDuringSurgery: '',
  year: '',
  complications: '',
};

function SurgerySection({ surgeries = [], onChange }) {
  const addEntry = () => {
    onChange?.([...surgeries, { ...emptyEntry }]);
  };

  const removeEntry = (index) => {
    onChange?.(surgeries.filter((_, i) => i !== index));
  };

  const updateEntry = (index, field, value) => {
    const updated = surgeries.map((entry, i) =>
      i === index ? { ...entry, [field]: value } : entry
    );
    onChange?.(updated);
  };

  return (
    <div className="section surgery-section">
      <h2 className="section-title">Surgery Details</h2>

      {surgeries.length === 0 && <p className="empty-text">No surgeries added yet.</p>}

      {surgeries.map((entry, index) => (
        <div key={index} className="entry-card">
          <div className="entry-header">
            <span className="entry-number">Surgery #{index + 1}</span>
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

          <div className="surgery-grid">
            <div className="form-group">
              <label>Surgery Name</label>
              <input
                type="text"
                placeholder="Name of surgery"
                value={entry.surgeryName || ''}
                onChange={(e) => updateEntry(index, 'surgeryName', e.target.value)}
              />
            </div>

            <div className="form-group">
              <label>Age During Surgery</label>
              <input
                type="number"
                min="0"
                placeholder="Age"
                value={entry.ageDuringSurgery || ''}
                onChange={(e) => updateEntry(index, 'ageDuringSurgery', e.target.value)}
              />
            </div>

            <div className="form-group">
              <label>Year</label>
              <input
                type="number"
                min="1900"
                max="2099"
                placeholder="Year"
                value={entry.year || ''}
                onChange={(e) => updateEntry(index, 'year', e.target.value)}
              />
            </div>

            <div className="form-group">
              <label>Surgery Complications</label>
              <input
                type="text"
                placeholder="Complications (if any)"
                value={entry.complications || ''}
                onChange={(e) => updateEntry(index, 'complications', e.target.value)}
              />
            </div>
          </div>
        </div>
      ))}

      {onChange && (
        <button type="button" className="add-btn" onClick={addEntry}>
          + Add Surgery
        </button>
      )}
    </div>
  );
}

export default SurgerySection;