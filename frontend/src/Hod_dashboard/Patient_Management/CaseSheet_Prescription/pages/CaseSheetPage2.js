import React, { useEffect, useState, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Header from '../components/Header/Header';
import AllergyAlert from '../components/AllergyAlert/AllergyAlert';
import DentalHistory from '../components/DentalHistory/DentalHistory';
import HabitsSection from '../components/HabitsSection/HabitsSection';
import ClinicalExamination from '../components/ClinicalExamination/ClinicalExamination';
import IntraoralFindings from '../components/IntraoralFindings/IntraoralFindings';
import PeriodontalStatus from '../components/PeriodontalStatus/PeriodontalStatus';
import OcclusionSection from '../components/OcclusionSection/OcclusionSection';
import OtherFindings from '../components/OtherFindings/OtherFindings';
import ProvisionalDiagnosis from '../components/ProvisionalDiagnosis/ProvisionalDiagnosis';
import { patientManagementPath } from '../../routes';
import api from '../../../../utils/api';

const initialPage2Data = {
  dentalHistory: '',
  habits: '',
  clinicalExamination: { softTissue: '', hardTissue: '', tmj: '' },
  intraoralFindings: { selectedTeeth: [], toothNotes: {} },
  periodontalStatus: '',
  occlusion: '',
  otherFindings: { findings: '', xrayFileName: '' },
  provisionalDiagnosis: '',
};

const CaseSheetPage2 = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const [caseSheetId, setCaseSheetId] = useState(null);
  const [page2Data, setPage2Data] = useState(initialPage2Data);
  const [allergy, setAllergy] = useState(null);
  const [loading, setLoading] = useState(true);
  const [readOnly, setReadOnly] = useState(false);
  const [patientDbId, setPatientDbId] = useState(null);
  const [consultationDate, setConsultationDate] = useState(null);

  // eslint-disable-next-line no-unused-vars
  const hasUserEditedRef = useRef(false);

  useEffect(() => { window.scrollTo({ top: 0, behavior: 'smooth' }); }, []);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const csId = params.get('casesheet_id');
    const mode  = params.get('mode');

    if (!csId) { setLoading(false); return; }

    setCaseSheetId(csId);
    setReadOnly(mode === 'view');

    api(`/doctor/casesheets/${csId}`)
      .then((json) => {
        if (!json.success) throw new Error(json.message);
        const { page1, page2 } = json.data;

        if (json.data.patient_id) setPatientDbId(json.data.patient_id);
        if (json.data.consultation_date) {
          // mysql2 may return DATE as a JS Date object serialized to UTC ISO string
          // Use toLocaleDateString to always get the correct local date
          setConsultationDate(new Date(json.data.consultation_date).toLocaleDateString('en-CA'));
        }

        if (page1) {
          setAllergy({ hasAllergy: page1.has_allergy ? 'Yes' : 'No', details: page1.allergy_details || '' });
        }

        if (page2) {
          const tf = page2.tooth_findings
            ? (typeof page2.tooth_findings === 'string' ? JSON.parse(page2.tooth_findings) : page2.tooth_findings)
            : { selectedTeeth: [], toothNotes: {} };

          setPage2Data({
            dentalHistory: page2.dental_history || '',
            habits: page2.habits_dental || '',
            clinicalExamination: {
              softTissue: page2.soft_tissue || '',
              hardTissue: page2.hard_tissue || '',
              tmj: page2.tmj || '',
            },
            intraoralFindings: tf,
            periodontalStatus: page2.periodontal_status || '',
            occlusion: page2.occlusion || '',
            otherFindings: {
              findings: page2.other_clinical_findings || '',
              xrayFileName: page2.xray_file_name || '',
            },
            provisionalDiagnosis: page2.provisional_diagnosis || '',
          });
        }
      })
      .catch((e) => { console.error(e); alert('Unable to load Page 2 data.'); })
      .finally(() => setLoading(false));
  }, [location.search]);

  const updateField = (field, value) => setPage2Data(prev => ({ ...prev, [field]: value }));
  const updateClinical = (field, value) => setPage2Data(prev => ({ ...prev, clinicalExamination: { ...prev.clinicalExamination, [field]: value } }));
  const updateIntraoral = (field, value) => setPage2Data(prev => ({ ...prev, intraoralFindings: { ...prev.intraoralFindings, [field]: value } }));
  const updateOtherFindings = (field, value) => setPage2Data(prev => ({ ...prev, otherFindings: { ...prev.otherFindings, [field]: value } }));

  const savePage2 = async () => {
    if (!caseSheetId) throw new Error('Casesheet ID missing');
    const { dentalHistory, habits, clinicalExamination, intraoralFindings,
            periodontalStatus, occlusion, otherFindings, provisionalDiagnosis } = page2Data;

    const json = await api(`/casesheets/${caseSheetId}/page2`, {
      method: 'PUT',
      body: JSON.stringify({
        dental_history:          dentalHistory,
        habits_dental:           habits,
        soft_tissue:             clinicalExamination.softTissue,
        hard_tissue:             clinicalExamination.hardTissue,
        tmj:                     clinicalExamination.tmj,
        tooth_findings:          intraoralFindings,
        periodontal_status:      periodontalStatus,
        occlusion,
        other_clinical_findings: otherFindings.findings,
        xray_file_name:          otherFindings.xrayFileName,
        provisional_diagnosis:   provisionalDiagnosis,
      }),
    });
    if (!json.success) throw new Error(json.message);
  };

  const handleSaveAndNext = async () => {
    try {
      await savePage2();
      navigate(`${patientManagementPath('casesheet/page3')}?casesheet_id=${caseSheetId}${readOnly ? '&mode=view' : ''}`);
    } catch (e) {
      console.error(e);
      alert('Failed to save Page 2. Please try again.');
    }
  };

  const handlePrevious = () => {
    navigate(`${patientManagementPath('casesheet')}?casesheet_id=${caseSheetId}${readOnly ? '&mode=view' : '&mode=edit'}`);
  };

  if (loading) return <div style={{ padding: 32 }}>Loading...</div>;

  return (
    <div className="case-sheet-container">
      <Header />
      <AllergyAlert allergy={allergy} />

      <DentalHistory data={page2Data.dentalHistory} onChange={readOnly ? undefined : (val) => updateField('dentalHistory', val)} />
      <HabitsSection data={page2Data.habits} onChange={readOnly ? undefined : (val) => updateField('habits', val)} />
      <ClinicalExamination data={page2Data.clinicalExamination} onChange={readOnly ? undefined : updateClinical} />
      <IntraoralFindings data={page2Data.intraoralFindings} onChange={readOnly ? undefined : updateIntraoral} />
      <PeriodontalStatus data={page2Data.periodontalStatus} onChange={readOnly ? undefined : (val) => updateField('periodontalStatus', val)} />
      <OcclusionSection data={page2Data.occlusion} onChange={readOnly ? undefined : (val) => updateField('occlusion', val)} />
      <OtherFindings
        data={page2Data.otherFindings}
        onChange={readOnly ? undefined : updateOtherFindings}
        patientId={patientDbId}
        consultationDate={consultationDate}
      />
      <ProvisionalDiagnosis data={page2Data.provisionalDiagnosis} onChange={readOnly ? undefined : (val) => updateField('provisionalDiagnosis', val)} />

      <div className="page-nav-group">
        <div className="form-buttons">
          <button type="button" className="nav-btn prev-btn" onClick={handlePrevious}>Previous Page</button>
          <button type="button" className="nav-btn next-btn" onClick={handleSaveAndNext}>
            {readOnly ? 'Next Page' : 'Save & Next Page'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CaseSheetPage2;
