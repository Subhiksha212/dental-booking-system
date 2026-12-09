import React, { useEffect, useRef, useState } from 'react';
import { API_ORIGIN, withAuthToken } from '../../../../../utils/api';
import './ConsentEvidence.css';

const SERVER = API_ORIGIN;

function ConsentEvidence({ casesheetId, readOnly, initialConsent, onUpload, onRemove }) {
  const [consent, setConsent] = useState(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => {
    if (initialConsent) setConsent(initialConsent);
  }, [initialConsent]);

  const handleUpload = async (file) => {
    if (!casesheetId || !file) return;
    setUploading(true);
    const form = new FormData();
    form.append('consent', file);

    try {
      const token = localStorage.getItem('authToken');
      const res = await fetch(`${SERVER}/api/upload/consent/${casesheetId}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: form,
      });
      const json = await res.json();
      if (json.success) {
        setConsent(json.consent);
        onUpload?.(json.consent.fileName);
      } else {
        alert(json.message || 'Upload failed');
      }
    } catch {
      alert('Upload failed. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const handleRemove = async () => {
    if (!casesheetId) return;
    try {
      const token = localStorage.getItem('authToken');
      const res = await fetch(`${SERVER}/api/upload/consent/${casesheetId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (json.success) { setConsent(null); onRemove?.(); }
      else alert(json.message || 'Failed to remove file');
    } catch {
      alert('Failed to remove file.');
    }
  };

  return (
    <div className="section consent-evidence">
      <h2 className="section-title">Consent Evidence</h2>

      <div className="evidence-block">
        <label className="evidence-label">
          Signed Consent Form (PDF)
        </label>

        {consent ? (
          <div className="consent-file-row">
            <span className="consent-file-name">📄 {consent.fileName}</span>
            <a
              href={withAuthToken(`${SERVER}${consent.url}`)}
              target="_blank"
              rel="noreferrer"
              className="consent-view-link"
            >
              View
            </a>
            {!readOnly && (
              <button
                type="button"
                className="consent-remove-btn"
                onClick={handleRemove}
              >
                Remove
              </button>
            )}
          </div>
        ) : !readOnly ? (
          <>
            <button
              type="button"
              className="evidence-btn"
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
            >
              {uploading ? 'Uploading…' : 'Upload Consent Form (PDF)'}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".pdf"
              className="hidden-file-input"
              onChange={e => {
                const f = e.target.files?.[0];
                if (f) handleUpload(f);
                e.target.value = '';
              }}
            />
          </>
        ) : (
          <p className="consent-empty-msg">No consent form uploaded.</p>
        )}
      </div>
    </div>
  );
}

export default ConsentEvidence;
