import React from 'react';
import './PatientInfo.css';

function PatientInfo({ data = {}, onChange, errors = {} }) {
  const calculateAge = (dob) => {
    if (!dob) return '';
    const birthDate = new Date(dob);
    if (Number.isNaN(birthDate.getTime())) return '';

    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    const dayDiff = today.getDate() - birthDate.getDate();

    if (monthDiff < 0 || (monthDiff === 0 && dayDiff < 0)) age -= 1;
    return age >= 0 ? String(age) : '';
  };

  const ageToDisplay =
    data.age !== undefined && data.age !== null && String(data.age).trim() !== ''
      ? String(data.age)
      : calculateAge(data.dob);

  const handleTypeOfCaseChange = (e) => {
    onChange?.('typeOfCase', e.target.value);
  };

  const handleReferredInToggle = (e) => {
    const checked = e.target.checked;
    onChange?.('referredIn', checked);

    if (!checked) {
      onChange?.('referredInDetails', '');
    }
  };

  const handleReferredInDetailsChange = (e) => {
    onChange?.('referredInDetails', e.target.value);
  };

  return (
    <div className="section patient-info">
      <h2 className="section-title">Patient Information</h2>

      <div className="patient-info-layout">
        {/* Left block */}
        <div className="info-block">
          <div className="info-pair">
            <span className="info-label">Patient ID</span>
            <span className="info-value">{data.patientId || '-'}</span>
          </div>

          <div className="info-pair">
            <span className="info-label">Date of Birth</span>
            <span className="info-value">{data.dob || '-'}</span>
          </div>

          <div className="info-pair">
            <span className="info-label">Gender</span>
            <span className="info-value">{data.gender || '-'}</span>
          </div>

          <div className="info-pair">
            <span className="info-label">Email</span>
            <span className="info-value">{data.email || '-'}</span>
          </div>

          {/* Referred In below Email */}
          <div className="info-pair info-pair-input">
            <label className="info-label" htmlFor="referredIn">
              Referred In
            </label>

            <div className="referred-input-wrap">
              <label className="referred-checkbox-label">
                <input
                  id="referredIn"
                  type="checkbox"
                  checked={Boolean(data.referredIn)}
                  onChange={handleReferredInToggle}
                />
                <span>Referred In</span>
              </label>

              {Boolean(data.referredIn) && (
                <input
                  type="text"
                  className="patient-info-select referral-details-input"
                  placeholder="Enter referral details"
                  value={data.referredInDetails || ''}
                  onChange={handleReferredInDetailsChange}
                />
              )}
            </div>
          </div>
        </div>

        {/* Right block */}
        <div className="info-block">
          <div className="info-pair">
            <span className="info-label">Patient Name</span>
            <span className="info-value">{data.fullName || '-'}</span>
          </div>

          <div className="info-pair">
            <span className="info-label">Age</span>
            <span className="info-value">{ageToDisplay || '-'}</span>
          </div>

          <div className="info-pair">
            <span className="info-label">Mobile Number</span>
            <span className="info-value">{data.mobile || '-'}</span>
          </div>

          <div className="info-pair">
            <span className="info-label">Address</span>
            <span className="info-value">{data.address || '-'}</span>
          </div>

          {/* Type of Case below Address */}
          <div className="info-pair info-pair-input">
            <label className="info-label" htmlFor="typeOfCase">
              Type of Case
            </label>

            <div className="info-input-wrap">
              <input
                id="typeOfCase"
                className="patient-info-select"
                type="text"
                list="typeOfCaseSuggestions"
                placeholder="Select type of case"
                value={data.typeOfCase || ''}
                onChange={handleTypeOfCaseChange}
              />

              <datalist id="typeOfCaseSuggestions">
                <option value="CGHS" />
                <option value="IP" />
                <option value="Master Health Checkup" />
                <option value="Assault" />
                <option value="Camp" />
              </datalist>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default PatientInfo;