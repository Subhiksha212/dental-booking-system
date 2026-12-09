import React, { useEffect, useState } from 'react';
import VoiceInput from '../VoiceInput/VoiceInput';
import { API_ORIGIN, withAuthToken } from '../../../../../utils/api';
import './OtherFindings.css';

const OtherFindings = ({ data, onChange, patientId, consultationDate }) => {
  const safe = data || { findings: '', xrayFileName: '' };

  const [xrays, setXrays] = useState([]);
  const [xrayLoading, setXrayLoading] = useState(false);
  const [showLightbox, setShowLightbox] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  // Fetch X-rays for this patient on the consultation date
  useEffect(() => {
    if (!patientId) return;
    setXrayLoading(true);
    const token = localStorage.getItem('authToken');
    const dateParam = consultationDate ? `?date=${consultationDate}` : '';
    fetch(`${API_ORIGIN}/api/xrays/by-patient/${patientId}${dateParam}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(r => r.json())
      .then(res => { if (res.success) setXrays(res.xrays || []); })
      .catch(err => console.error('X-ray fetch error:', err))
      .finally(() => setXrayLoading(false));
  }, [patientId, consultationDate]);

  // Close lightbox on Escape
  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') setShowLightbox(false); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const formatDateTime = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    if (isNaN(d)) return dateStr;
    return d.toLocaleString('en-IN', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit', hour12: true,
    });
  };

  const hasXray = xrays.length > 0;
  const current = xrays[activeIndex] || null;

  return (
    <div className="section other-findings">
      <h2 className="section-title">Other Findings</h2>

      {/* Findings text — unchanged, voice input still works */}
      <VoiceInput
        value={safe.findings}
        onChange={(val) => onChange?.('findings', val)}
        placeholder="Enter other findings..."
      />

      {/* X-ray section — fetched from server by patient + date */}
      <div className="xray-attach-group">
        {xrayLoading ? (
          <button type="button" className="xray-btn" disabled>Loading X-Ray...</button>
        ) : hasXray ? (
          <div className="xray-action-row">
            <button
              type="button"
              className="xray-btn xray-view-btn"
              onClick={() => { setActiveIndex(0); setShowLightbox(true); }}
            >
              View X-Ray {xrays.length > 1 ? `(${xrays.length})` : ''}
            </button>
            {xrays[0]?.uploaded_at && (
              <span className="xray-upload-badge">
                Uploaded: {formatDateTime(xrays[0].uploaded_at)}
              </span>
            )}
          </div>
        ) : (
          <p style={{ fontSize: 13, color: '#888', margin: '8px 0 0' }}>
            No X-ray uploaded for this visit.
          </p>
        )}
      </div>

      {/* Lightbox */}
      {showLightbox && current && (
        <div className="xray-lightbox" onClick={() => setShowLightbox(false)}>
          <div className="xray-lightbox-content" onClick={e => e.stopPropagation()}>
            <div className="xray-lightbox-header">
              <div>
                <h3>{current.original_name}</h3>
                {current.uploaded_at && (
                  <span className="xray-lightbox-timestamp">
                    Uploaded: {formatDateTime(current.uploaded_at)}
                  </span>
                )}
              </div>
              <button className="xray-lightbox-close" onClick={() => setShowLightbox(false)}>✕</button>
            </div>

            <div className="xray-lightbox-body">
              <img
                src={withAuthToken(current.url?.startsWith('http') ? current.url : `${API_ORIGIN}${current.url}`)}
                alt={current.original_name}
                className="xray-lightbox-img"
              />
            </div>

            {xrays.length > 1 && (
              <div className="xray-lightbox-selector">
                <p className="xray-selector-label">All X-rays for this visit:</p>
                <div className="xray-thumb-list">
                  {xrays.map((x, idx) => (
                    <button
                      key={x.id}
                      type="button"
                      className={`xray-thumb-btn ${idx === activeIndex ? 'active' : ''}`}
                      onClick={() => setActiveIndex(idx)}
                    >
                      <span style={{ fontWeight: 600 }}>X-Ray #{idx + 1}</span>
                      <span className="xray-thumb-time">({formatDateTime(x.uploaded_at)})</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default OtherFindings;
