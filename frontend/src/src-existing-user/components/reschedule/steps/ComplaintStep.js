import React, { useState, useCallback, useMemo } from 'react';
import '../../reschedule.css';// =====================
// CONSTANTS
// =====================
const COMPLAINT_CATEGORIES = {
  "Pain & Infection": [
    "Tooth Pain",
    "Bleeding Gums",
    "Swelling",
    "Bad Breath"
  ],

  "Tooth Conditions": [
    "Tooth Decay / Cavity",
    "Sensitivity",
    "Difficulty in Chewing",
    "Impacted Tooth",
    "Missing Tooth"
  ],

  "Alignment & Growth": [
    "Unaligned Teeth",
    "Teething Issues"
  ],

  "Consultation": [
    "General Checkup",
    "Cosmetic Consultation"
  ]
};

const MAX_OTHER_LENGTH = 100;

// =====================
// COMPLAINT STEP COMPONENT
// =====================
function ComplaintStep({ complaints, onComplaintsChange, onOtherChange }) {
  const [otherText, setOtherText] = useState('');

  // =====================
  // EVENT HANDLERS
  // =====================

  const handleComplaintToggle = useCallback((complaint) => {
    onComplaintsChange(complaint);
  }, [onComplaintsChange]);

  const handleOtherChange = useCallback((e) => {
    const value = e.target.value;

    if (value.length > MAX_OTHER_LENGTH) return;

    setOtherText(value);

    const trimmedValue = value.trim();
    onOtherChange(trimmedValue !== '' ? trimmedValue : '');
  }, [onOtherChange]);

  // =====================
  // MEMOIZED VALUES
  // =====================

  const selectedStandardComplaints = useMemo(() => {
    return complaints.filter((c) => !c.startsWith('Other: '));
  }, [complaints]);

  // =====================
  // RENDER
  // =====================

  return (
    <div className="form-step">
      <h3>Select Complaint</h3>
      <p>
        
      </p>

      {/* STANDARD COMPLAINT OPTIONS */}
      
      {/* STANDARD COMPLAINT OPTIONS */}
{Object.entries(COMPLAINT_CATEGORIES).map(
  ([category, complaintsList]) => (
    <div key={category} className="complaint-category">

      <h4 className="category-title">{category}</h4>

      <div className="checkbox-group">
        {complaintsList.map((complaint) => {
          const isChecked =
            selectedStandardComplaints.includes(complaint);

          return (
            <div
              key={complaint}
              className={`checkbox-item ${isChecked ? 'checked' : ''}`}
              onClick={() => handleComplaintToggle(complaint)}
              style={{ cursor: 'pointer' }}
            >
              <input
                type="checkbox"
                checked={isChecked}
                readOnly
              />
              <label>{complaint}</label>
            </div>
          );
        })}
      </div>

    </div>
  )
)}

      {/* CUSTOM COMPLAINT INPUT */}
      <div className="other-complaint-section">
        <h4>Other Complaint (Optional)</h4>

        <input
          type="text"
          placeholder="Type complaint not listed above..."
          value={otherText}
          onChange={handleOtherChange}
          className="other-input"
          maxLength={MAX_OTHER_LENGTH}
        />

        {otherText && (
          <div className="input-helper">
            <small>
              {otherText.length} / {MAX_OTHER_LENGTH} characters
            </small>
          </div>
        )}
      </div>

      {/* SUMMARY OF SELECTED COMPLAINTS */}
      {complaints.length > 0 && (
        <div className="selected-info">
          <p><strong>Selected Complaints</strong></p>

          <ul style={{ marginTop: '8px', paddingLeft: '20px' }}>
            {complaints.map((complaint) => (
              <li key={complaint} style={{ marginBottom: '4px' }}>
                {complaint.startsWith('Other: ')
                  ? `Others: ${complaint.replace('Other: ', '')}` 
                  : complaint}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default ComplaintStep;