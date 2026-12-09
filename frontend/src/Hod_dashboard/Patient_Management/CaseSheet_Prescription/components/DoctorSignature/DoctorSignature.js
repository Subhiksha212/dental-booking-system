import React from 'react';
import './DoctorSignature.css';

const DoctorSignature = ({
  referredOut = false,
  referralDetails = '',
  onReferredOutChange,
  onReferralDetailsChange,
}) => {
  return (
    <div className="doctor-signature">
      <div className="signature-line-area">
        {/* LEFT: Referral block */}
        <div className="referral-block">
          {/* Referred Out */}
          <label className="referral-checkbox-label">
            <input
              type="checkbox"
              checked={referredOut}
              onChange={(e) => onReferredOutChange?.(e.target.checked)}
            />
            <span>Referred Out</span>
          </label>

          {referredOut && (
            <input
              type="text"
              className="referral-input"
              placeholder="Enter referral details"
              value={referralDetails}
              onChange={(e) => onReferralDetailsChange?.(e.target.value)}
            />
          )}
        </div>

        {/* RIGHT: Signature block */}
        <div className="signature-placeholder">
          <div className="signature-line" />
          <p className="signature-label">
            Doctor&apos;s Signature &amp; Seal
            <br />
            with Reg No.
          </p>
        </div>
      </div>
    </div>
  );
};

export default DoctorSignature;