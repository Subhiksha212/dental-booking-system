import React from 'react';
import VoiceInput from '../VoiceInput/VoiceInput';
import './IntraoralFindings.css';

const IntraoralFindings = ({ data, onChange }) => {
  const deciduousUpper = ['55', '54', '53', '52', '51', '61', '62', '63', '64', '65'];
  const deciduousLower = ['85', '84', '83', '82', '81', '71', '72', '73', '74', '75'];
  const permanentUpper = ['18', '17', '16', '15', '14', '13', '12', '11', '21', '22', '23', '24', '25', '26', '27', '28'];
  const permanentLower = ['48', '47', '46', '45', '44', '43', '42', '41', '31', '32', '33', '34', '35', '36', '37', '38'];

  const allClickable = [...deciduousUpper, ...permanentUpper, ...permanentLower, ...deciduousLower];

  const safe = data || { selectedTeeth: [], toothNotes: {} };
  const selectedTeeth = safe.selectedTeeth || [];
  const toothNotes = safe.toothNotes || {};

  const setSelectedTeeth = (next) => onChange?.('selectedTeeth', next);
  const setToothNotes = (next) => onChange?.('toothNotes', next);

  const toggleTooth = (tooth) => {
    if (!tooth || !allClickable.includes(tooth)) return;

    const nextSelected = selectedTeeth.includes(tooth)
      ? selectedTeeth.filter((t) => t !== tooth)
      : [...selectedTeeth, tooth];

    setSelectedTeeth(nextSelected);
  };

  const updateNote = (tooth, value) => {
    setToothNotes({ ...toothNotes, [tooth]: value });
  };

  const removeTooth = (tooth) => {
    const nextSelected = selectedTeeth.filter((t) => t !== tooth);
    setSelectedTeeth(nextSelected);

    const nextNotes = { ...toothNotes };
    delete nextNotes[tooth];
    setToothNotes(nextNotes);
  };

  const isSelected = (tooth) => tooth && selectedTeeth.includes(tooth);

  const deciduousIn16 = (teeth) => {
    const row = Array(16).fill('');
    teeth.forEach((t, i) => {
      row[3 + i] = t;
    });
    return row;
  };

  const decUpperRow = deciduousIn16(deciduousUpper);
  const decLowerRow = deciduousIn16(deciduousLower);

  return (
    <div className="section intraoral-findings">
      <h2 className="section-title">Intraoral Findings</h2>

      <div className="tooth-chart-wrapper">
        <table className="tooth-chart-table" cellSpacing="0" cellPadding="0">
          <tbody>
            <tr className="number-row">
              {decUpperRow.map((t, i) => (
                <td
                  key={`du-num-${i}`}
                  className={`num-cell ${t ? 'clickable' : ''} ${isSelected(t) ? 'selected' : ''}`}
                  onClick={() => toggleTooth(t)}
                >
                  {t}
                </td>
              ))}
            </tr>

            <tr className="box-row deciduous-box-row">
              {decUpperRow.map((t, i) => (
                <td
                  key={`du-box-${i}`}
                  className={t ? `box-cell clickable ${isSelected(t) ? 'selected' : ''}` : 'no-box'}
                  onClick={() => toggleTooth(t)}
                />
              ))}
            </tr>

            <tr className="box-row labeled-box-row">
              {permanentUpper.map((t, i) => (
                <td
                  key={`pu-${i}`}
                  className={`box-cell clickable ${isSelected(t) ? 'selected' : ''}`}
                  onClick={() => toggleTooth(t)}
                >
                  <span className="box-label">{t}</span>
                </td>
              ))}
            </tr>

            <tr className="box-row empty-box-row">
              {permanentUpper.map((t, i) => (
                <td
                  key={`eu-${i}`}
                  className={`box-cell clickable ${isSelected(t) ? 'selected' : ''}`}
                  onClick={() => toggleTooth(t)}
                />
              ))}
            </tr>

            <tr className="midline-row">
              <td colSpan="16" className="midline-cell" />
            </tr>

            <tr className="box-row empty-box-row">
              {permanentLower.map((t, i) => (
                <td
                  key={`el-${i}`}
                  className={`box-cell clickable ${isSelected(t) ? 'selected' : ''}`}
                  onClick={() => toggleTooth(t)}
                />
              ))}
            </tr>

            <tr className="box-row labeled-box-row">
              {permanentLower.map((t, i) => (
                <td
                  key={`pl-${i}`}
                  className={`box-cell clickable ${isSelected(t) ? 'selected' : ''}`}
                  onClick={() => toggleTooth(t)}
                >
                  <span className="box-label">{t}</span>
                </td>
              ))}
            </tr>

            <tr className="box-row deciduous-box-row">
              {decLowerRow.map((t, i) => (
                <td
                  key={`dl-box-${i}`}
                  className={t ? `box-cell clickable ${isSelected(t) ? 'selected' : ''}` : 'no-box'}
                  onClick={() => toggleTooth(t)}
                />
              ))}
            </tr>

            <tr className="number-row">
              {decLowerRow.map((t, i) => (
                <td
                  key={`dl-num-${i}`}
                  className={`num-cell ${t ? 'clickable' : ''} ${isSelected(t) ? 'selected' : ''}`}
                  onClick={() => toggleTooth(t)}
                >
                  {t}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>

      {selectedTeeth.length > 0 && (
        <div className="selected-teeth-notes">
          <h3 className="notes-heading">Selected Teeth Notes</h3>

          <div className="selected-teeth-table-scroll">
            <table className="selected-teeth-table" cellSpacing="0" cellPadding="0">
              <thead>
                <tr>
                  <th style={{ width: 70 }}>S.No</th>
                  <th style={{ width: 110 }}>Tooth No</th>
                  <th>Findings</th>
                  <th style={{ width: 120 }} />
                </tr>
              </thead>

              <tbody>
                {selectedTeeth.map((tooth, idx) => (
                  <tr key={tooth}>
                    <td>{idx + 1}</td>
                    <td className="tooth-no-cell">{tooth}</td>

                    <td>
                      <VoiceInput
                        value={toothNotes[tooth] || ''}
                        onChange={(val) => updateNote(tooth, val)}
                        placeholder={`Enter findings for tooth ${tooth}...`}
                      />
                    </td>

                    <td>
                      <button
                        type="button"
                        className="remove-tooth-btn"
                        onClick={() => removeTooth(tooth)}
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default IntraoralFindings;