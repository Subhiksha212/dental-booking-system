import React, { useEffect, useRef, useState } from 'react';
import { API_ORIGIN, withAuthToken } from '../../../../../utils/api';
import './BeforeAfterImages.css';

const SERVER = API_ORIGIN;

function BeforeAfterImages({ casesheetId, readOnly, initialImages = [] }) {
  const [beforeImages, setBeforeImages] = useState([]);
  const [afterImages, setAfterImages] = useState([]);
  const [uploading, setUploading] = useState({ before: false, after: false });
  const [lightbox, setLightbox] = useState(null); // { url, name }

  const beforeRef = useRef(null);
  const afterRef = useRef(null);

  useEffect(() => {
    setBeforeImages(initialImages.filter(i => i.image_type === 'before'));
    setAfterImages(initialImages.filter(i => i.image_type === 'after'));
  }, [initialImages]);

  // Close lightbox on Escape key
  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') setLightbox(null); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const handleUpload = async (type, file) => {
    if (!casesheetId || !file) return;
    const current = type === 'before' ? beforeImages : afterImages;
    if (current.length >= 5) { alert('Maximum 5 images allowed per type'); return; }

    setUploading(prev => ({ ...prev, [type]: true }));
    const form = new FormData();
    form.append('image', file);

    try {
      const token = localStorage.getItem('authToken');
      const res = await fetch(`${SERVER}/api/upload/images/${casesheetId}?type=${type}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: form,
      });
      const json = await res.json();
      if (json.success) {
        const setter = type === 'before' ? setBeforeImages : setAfterImages;
        setter(prev => [...prev, json.image]);
      } else {
        alert(json.message || 'Upload failed');
      }
    } catch {
      alert('Upload failed. Please try again.');
    } finally {
      setUploading(prev => ({ ...prev, [type]: false }));
    }
  };

  const handleRemove = async (type, imageId) => {
    try {
      const token = localStorage.getItem('authToken');
      const res = await fetch(`${SERVER}/api/upload/images/${imageId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (json.success) {
        const setter = type === 'before' ? setBeforeImages : setAfterImages;
        setter(prev => prev.filter(img => img.id !== imageId));
      } else {
        alert(json.message || 'Failed to remove image');
      }
    } catch {
      alert('Failed to remove image.');
    }
  };

  const renderPanel = (type) => {
    const images = type === 'before' ? beforeImages : afterImages;
    const ref = type === 'before' ? beforeRef : afterRef;
    const isUploading = uploading[type];
    const canAdd = !readOnly && images.length < 5;

    return (
      <div className="ba-card">
        <h3 className="ba-label">{type === 'before' ? 'Before Treatment' : 'After Treatment'}</h3>

        {images.length > 0 && (
          <div className="ba-thumb-grid">
            {images.map(img => (
              <div key={img.id} className="ba-thumb-wrap">
                <img
                  src={withAuthToken(`${SERVER}${img.url}`)}
                  alt={img.file_name}
                  className="ba-thumb"
                  onClick={() => setLightbox({ url: withAuthToken(`${SERVER}${img.url}`), name: img.file_name })}
                  title="Click to view"
                />
                {!readOnly && (
                  <button
                    type="button"
                    className="ba-remove-btn"
                    onClick={() => handleRemove(type, img.id)}
                    title="Remove image"
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {canAdd && (
          <button
            type="button"
            className="ba-upload-btn"
            onClick={() => ref.current?.click()}
            disabled={isUploading}
          >
            {isUploading
              ? 'Uploading…'
              : images.length === 0
              ? `+ Upload ${type} image`
              : `+ Add another (${images.length}/5)`}
          </button>
        )}

        {!readOnly && images.length >= 5 && (
          <p className="ba-max-msg">Maximum 5 images reached</p>
        )}

        {readOnly && images.length === 0 && (
          <p className="ba-empty-msg">No images uploaded</p>
        )}

        <input
          ref={ref}
          type="file"
          accept="image/*"
          className="hidden-file-input"
          onChange={e => {
            const file = e.target.files?.[0];
            if (file) handleUpload(type, file);
            e.target.value = '';
          }}
        />
      </div>
    );
  };

  return (
    <div className="before-after-images">
      <div className="before-after-grid">
        {renderPanel('before')}
        {renderPanel('after')}
      </div>

      {lightbox && (
        <div className="ba-lightbox-overlay" onClick={() => setLightbox(null)}>
          <div className="ba-lightbox-box" onClick={e => e.stopPropagation()}>
            <button className="ba-lightbox-close" onClick={() => setLightbox(null)}>×</button>
            <img src={lightbox.url} alt={lightbox.name} className="ba-lightbox-img" />
            <p className="ba-lightbox-name">{lightbox.name}</p>
          </div>
        </div>
      )}
    </div>
  );
}

export default BeforeAfterImages;
