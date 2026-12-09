import React, { useCallback, useEffect } from 'react';
import './styles.css';

// =====================
// CONSTANTS
// =====================
const MODAL_MESSAGES = {
  title: 'Cancel Booking',
  description: 'Are you sure you want to cancel? All your entered data will be lost.',
  confirmText: 'Yes, Cancel Booking',
  cancelText: 'No, Continue',
  warning: 'This action cannot be undone.',
};

// =====================
// UTILITY FUNCTIONS
// =====================

const createEscapeKeyHandler = (onCancel) => {
  return (event) => {
    if (event.key === 'Escape') {
      onCancel();
    }
  };
};

// =====================
// CANCEL CONFIRMATION COMPONENT
// =====================
function CancelConfirmation({ onConfirm, onCancel }) {
  
  const handleConfirmClick = useCallback(() => {
    if (typeof onConfirm === 'function') {
      onConfirm();
    }
  }, [onConfirm]);

  const handleCancelClick = useCallback(() => {
    if (typeof onCancel === 'function') {
      onCancel();
    }
  }, [onCancel]);

  const handleOverlayClick = useCallback(
    (event) => {
      if (event.target === event.currentTarget) {
        handleCancelClick();
      }
    },
    [handleCancelClick]
  );

  useEffect(() => {
    const escapeHandler = createEscapeKeyHandler(handleCancelClick);
    document.addEventListener('keydown', escapeHandler);

    return () => {
      document.removeEventListener('keydown', escapeHandler);
    };
  }, [handleCancelClick]);

  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, []);

  // ✅ Validation happens AFTER all hooks
  if (typeof onConfirm !== 'function') {
    console.error('CancelConfirmation: onConfirm must be a function');
    return null;
  }

  if (typeof onCancel !== 'function') {
    console.error('CancelConfirmation: onCancel must be a function');
    return null;
  }

  return (
    <div
      className="modal-overlay"
      onClick={handleOverlayClick}
      role="alertdialog"
      aria-labelledby="cancel-modal-title"
      aria-describedby="cancel-modal-description"
      aria-modal="true"
    >
      <div className="modal-content">
        <h3 id="cancel-modal-title">{MODAL_MESSAGES.title}</h3>

        <p id="cancel-modal-description">{MODAL_MESSAGES.description}</p>

        <div
          style={{
            marginBottom: '15px',
            padding: '10px 12px',
            backgroundColor: '#ffebee',
            border: '1px solid #f44336',
            borderRadius: '6px',
            fontSize: '12px',
            color: '#c62828',
            fontWeight: '500',
          }}
        >
          ⚠️ {MODAL_MESSAGES.warning}
        </div>

        <div className="modal-buttons">
          <button
            className="btn btn-secondary"
            onClick={handleCancelClick}
            aria-label={MODAL_MESSAGES.cancelText}
          >
            {MODAL_MESSAGES.cancelText}
          </button>

          <button
            className="btn btn-danger"
            onClick={handleConfirmClick}
            aria-label={MODAL_MESSAGES.confirmText}
          >
            {MODAL_MESSAGES.confirmText}
          </button>
        </div>

        <p
          style={{
            marginTop: '15px',
            fontSize: '12px',
            color: '#999',
            textAlign: 'center',
            borderTop: '1px solid #eee',
            paddingTop: '12px',
          }}
        >
          Press <kbd>Esc</kbd> to continue, or click outside this dialog.
        </p>
      </div>
    </div>
  );
}

export default CancelConfirmation;