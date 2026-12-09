import React, { useState, useEffect } from 'react';
import './VitalSigns.css';

function VitalSigns({ data = {}, onChange, errors = {} }) {
  const [height, setHeight]               = useState('');
  const [weight, setWeight]               = useState('');
  const [bmi, setBmi]                     = useState('');
  const [spo2, setSpo2]                   = useState('');
  const [pulse, setPulse]                 = useState('');
  const [bloodPressure, setBloodPressure] = useState('');
  const [temperature, setTemperature]     = useState('');
  const [respiratoryRate, setRespiratoryRate] = useState('');

  // Sync from parent when data loads from DB
  useEffect(() => {
    setHeight(data.height ?? '');
    setWeight(data.weight ?? '');
    setBmi(data.bmi ?? '');
    setSpo2(data.spo2 ?? '');
    setPulse(data.pulse ?? '');
    setBloodPressure(data.bloodPressure ?? '');
    setTemperature(data.temperature ?? '');
    setRespiratoryRate(data.respiratoryRate ?? '');
  }, [data.height, data.weight, data.bmi, data.spo2, data.pulse,
      data.bloodPressure, data.temperature, data.respiratoryRate]);

  const calcBmi = (h, w) => {
    const hNum = parseFloat(h);
    const wNum = parseFloat(w);
    return (hNum > 0 && wNum > 0) ? (wNum / ((hNum / 100) ** 2)).toFixed(2) : '';
  };

  const handleHeight = (e) => {
    const val = e.target.value;
    const newBmi = calcBmi(val, weight);
    setHeight(val);
    setBmi(newBmi);
    onChange?.('height', val);
    onChange?.('bmi', newBmi);
  };

  const handleWeight = (e) => {
    const val = e.target.value;
    const newBmi = calcBmi(height, val);
    setWeight(val);
    setBmi(newBmi);
    onChange?.('weight', val);
    onChange?.('bmi', newBmi);
  };

  const handleSpo2 = (e) => { setSpo2(e.target.value); onChange?.('spo2', e.target.value); };
  const handlePulse = (e) => { setPulse(e.target.value); onChange?.('pulse', e.target.value); };
  const handleBp = (e) => { setBloodPressure(e.target.value); onChange?.('bloodPressure', e.target.value); };
  const handleTemp = (e) => { setTemperature(e.target.value); onChange?.('temperature', e.target.value); };
  const handleRR = (e) => { setRespiratoryRate(e.target.value); onChange?.('respiratoryRate', e.target.value); };

  const ro = !onChange;

  return (
    <div className="section vital-signs">
      <h2 className="section-title">Vital Signs</h2>

      <div className="vitals-grid">
        <div className="form-group">
          <label>Height (cm) <span className="required">*</span></label>
          <input
            type="number"
            min="0"
            placeholder="cm"
            value={height}
            readOnly={ro}
            onChange={handleHeight}
          />
          {errors.height && <span className="error">{errors.height}</span>}
        </div>

        <div className="form-group">
          <label>Weight (kg) <span className="required">*</span></label>
          <input
            type="number"
            min="0"
            placeholder="kg"
            value={weight}
            readOnly={ro}
            onChange={handleWeight}
          />
          {errors.weight && <span className="error">{errors.weight}</span>}
        </div>

        <div className="form-group">
          <label>BMI (kg/m²)</label>
          <input
            type="text"
            value={bmi}
            readOnly
            placeholder="Auto-calculated"
            className="readonly-input"
          />
        </div>

        <div className="form-group">
          <label>SpO2 (%) <span className="required">*</span></label>
          <input
            type="number"
            min="0"
            max="100"
            placeholder="%"
            value={spo2}
            readOnly={ro}
            onChange={handleSpo2}
          />
          {errors.spo2 && <span className="error">{errors.spo2}</span>}
        </div>

        <div className="form-group">
          <label>Pulse (bpm) <span className="required">*</span></label>
          <input
            type="number"
            min="0"
            placeholder="bpm"
            value={pulse}
            readOnly={ro}
            onChange={handlePulse}
          />
          {errors.pulse && <span className="error">{errors.pulse}</span>}
        </div>

        <div className="form-group">
          <label>Blood Pressure <span className="required">*</span></label>
          <input
            type="text"
            placeholder="e.g. 120/80 mmHg"
            value={bloodPressure}
            readOnly={ro}
            onChange={handleBp}
          />
          {errors.bloodPressure && <span className="error">{errors.bloodPressure}</span>}
        </div>

        <div className="form-group">
          <label>Temperature (°F)</label>
          <input
            type="number"
            step="0.1"
            placeholder="°F (optional)"
            value={temperature}
            readOnly={ro}
            onChange={handleTemp}
          />
        </div>

        <div className="form-group">
          <label>Respiratory Rate (mins)</label>
          <input
            type="number"
            min="0"
            placeholder="mins (optional)"
            value={respiratoryRate}
            readOnly={ro}
            onChange={handleRR}
          />
        </div>
      </div>
    </div>
  );
}

export default VitalSigns;
