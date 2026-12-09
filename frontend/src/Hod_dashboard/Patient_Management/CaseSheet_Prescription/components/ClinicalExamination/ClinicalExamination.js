import React from 'react';
import VoiceInput from '../VoiceInput/VoiceInput';
import './ClinicalExamination.css';

function ClinicalExamination({ data = { softTissue: '', hardTissue: '', tmj: '' }, onChange }) {
  const setField = (field, value) => {
    if (!onChange) return;
    onChange(field, value);
  };

  return (
    <div className="section clinical-examination">
      <h2 className="section-title">Clinical Examination</h2>

      <div className="clinical-field">
        <h3 className="sub-title">Soft Tissue</h3>
        <VoiceInput
          value={data.softTissue}
          onChange={(val) => setField('softTissue', val)}
          placeholder="Enter soft tissue findings..."
        />
      </div>

      <div className="clinical-field">
        <h3 className="sub-title">Hard Tissue</h3>
        <VoiceInput
          value={data.hardTissue}
          onChange={(val) => setField('hardTissue', val)}
          placeholder="Enter hard tissue findings..."
        />
      </div>

      <div className="clinical-field">
        <h3 className="sub-title">TMJ</h3>
        <VoiceInput
          value={data.tmj}
          onChange={(val) => setField('tmj', val)}
          placeholder="Enter tmj findings..."
        />
      </div>
    </div>
  );
}

export default ClinicalExamination;