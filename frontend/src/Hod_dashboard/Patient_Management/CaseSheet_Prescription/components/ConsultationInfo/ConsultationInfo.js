import React, { useEffect } from 'react';
import './ConsultationInfo.css';

function ConsultationInfo({ data = {}, onChange }) {
  useEffect(() => {
    if (!onChange) return;
    // Only auto-fill when values are missing
    if (data.date && data.time) return;

    const now = new Date();

    const day = String(now.getDate()).padStart(2, '0');
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const year = now.getFullYear();
    const currentDate = `${day}/${month}/${year}`;

    let hours = now.getHours();
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours === 0 ? 12 : hours;
    const currentTime = `${String(hours).padStart(2, '0')}:${minutes} ${ampm}`;

    onChange('date', currentDate);
    onChange('time', currentTime);
  }, [data.date, data.time, onChange]);

  return (
    <div className="section consultation-info">
      <h2 className="section-title">Consultation Info</h2>

      <div className="consultation-row">
        <div className="consultation-field">
          <label>Date</label>
          <input type="text" value={data.date || ''} readOnly className="readonly-field" />
        </div>

        <div className="consultation-field">
          <label>Time</label>
          <input type="text" value={data.time || ''} readOnly className="readonly-field" />
        </div>

        <div className="consultation-field">
          <label>S/B Dr.</label>
          <input
            type="text"
            placeholder="Doctor name"
            value={data.doctor || ''}
            onChange={(e) => onChange?.('doctor', e.target.value)}
          />
        </div>
      </div>
    </div>
  );
}

export default ConsultationInfo;