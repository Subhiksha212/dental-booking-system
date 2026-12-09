import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

import Header from '../components/Header/Header';
import AllergyAlert from '../components/AllergyAlert/AllergyAlert';
import PatientInfo from '../components/PatientInfo/PatientInfo';
import VitalSigns from '../components/VitalSigns/VitalSigns';
import PainScale from '../components/PainScale/PainScale';
import ConsultationInfo from '../components/ConsultationInfo/ConsultationInfo';
import AllergySection from '../components/AllergySection/AllergySection';
import PresentComplaints from '../components/PresentComplaints/PresentComplaints';
import PersonalHistory from '../components/PersonalHistory/PersonalHistory';
import NutritionalStatus from '../components/NutritionalStatus/NutritionalStatus';
import ConsentEvidence from '../components/ConsentEvidence/ConsentEvidence';
import PastHistory from '../components/PastHistory/PastHistory';
import MenstrualHistory from '../components/MenstrualHistory/MenstrualHistory';
import { patientManagementPath } from '../../routes';
import api from '../../../../utils/api';

const initialFormData = {
  patientInfo: {
    patientId: '',
    fullName: '',
    dob: '',
    age: '',
    gender: '',
    mobile: '',
    email: '',
    address: '',
    typeOfCase: '',
    referredIn: false,
    referredInDetails: '',
    autoFilled: false,
  },
  vitals: {
    height: '',
    weight: '',
    bmi: '',
    spo2: '',
    pulse: '',
    bloodPressure: '',
    temperature: '',
    respiratoryRate: '',
  },
  painScore: '',
  consultation: {
    date: '',
    time: '',
    doctor: '',
  },
  allergy: {
    hasAllergy: '',
    details: '',
  },
  presentComplaints: '',
  personalHistory: [],
  otherHabit: '',
  nutritionalStatus: '',
  pastHistory: {
    diseases: {
      HTN: false, CAD: false, DM: false, COPD: false, APD: false,
      'Seizure Disorder': false, CKD: false, 'Thyroid Disorder': false, Others: false,
    },
    hasPreviousHospitalization: '',
    hospitalizations: [],
    hasPreviousSurgery: '',
    surgeries: [],
    otherDisease: '',
  },
  menstrualHistory: { type: '', lmpDate: '' },
  consentEvidence: { signedConsentFile: null, signedConsentFileName: '', videoConsentRecorded: false },
};

// Map DB row → form shape
function dbToForm(cs) {
  const page1 = cs.page1 || {};
  const address = [cs.door_no, cs.street, cs.city, cs.state, cs.postal_code, cs.country]
    .filter(Boolean).join(', ');

  const pastDiseases = page1.past_diseases
    ? (typeof page1.past_diseases === 'string' ? JSON.parse(page1.past_diseases) : page1.past_diseases)
    : {};
  const personalHistory = page1.personal_history
    ? (typeof page1.personal_history === 'string' ? JSON.parse(page1.personal_history) : page1.personal_history)
    : [];

  return {
    patientInfo: {
      patientId: cs.formatted_patient_id || String(cs.patient_id),
      patientDbId: cs.patient_id,
      fullName: `${cs.first_name || ''} ${cs.last_name || ''}`.trim(),
      dob: cs.dob ? String(cs.dob).slice(0, 10) : '',
      age: '',
      gender: cs.gender || '',
      mobile: cs.phone || '',
      email: cs.email || '',
      address,
      typeOfCase: cs.type_of_case || '',
      referredIn: Boolean(cs.referred_in),
      referredInDetails: page1.referred_in_details || '',
      autoFilled: true,
    },
    vitals: {
      height: page1.height || '',
      weight: page1.weight || '',
      bmi: page1.bmi || '',
      spo2: page1.spo2 || '',
      pulse: page1.pulse || '',
      bloodPressure: page1.blood_pressure || '',
      temperature: page1.temperature || '',
      respiratoryRate: page1.respiratory_rate || '',
    },
    painScore: page1.pain_score || '',
    consultation: {
      date: cs.consultation_date ? String(cs.consultation_date).slice(0, 10) : '',
      time: cs.consultation_time || '',
      doctor: cs.doctorName || '',
    },
    allergy: {
      hasAllergy: page1.has_allergy != null ? (page1.has_allergy ? 'Yes' : 'No') : '',
      details: page1.allergy_details || '',
    },
    presentComplaints: page1.present_complaints || cs.chief_complaint || '',
    personalHistory,
    otherHabit: page1.other_habit || '',
    nutritionalStatus: page1.nutritional_status || '',
    pastHistory: {
      diseases: { ...initialFormData.pastHistory.diseases, ...pastDiseases },
      hasPreviousHospitalization: page1.has_previous_hospitalization != null
        ? (page1.has_previous_hospitalization ? 'Yes' : 'No') : '',
      hospitalizations: (cs.hospitalizations || []).map(h => ({
        hospital_name: h.hospital_name, purpose: h.purpose, treatment_done: h.treatment_done,
      })),
      hasPreviousSurgery: page1.has_previous_surgery != null
        ? (page1.has_previous_surgery ? 'Yes' : 'No') : '',
      surgeries: (cs.surgeries || []).map(s => ({
        surgery_name: s.surgery_name, age_during_surgery: s.age_during_surgery,
        year: s.year, complications: s.complications,
      })),
      otherDisease: page1.other_disease || '',
    },
    menstrualHistory: {
      type: page1.menstrual_type || '',
      lmpDate: page1.lmp_date ? String(page1.lmp_date).slice(0, 10) : '',
    },
    consentEvidence: {
      signedConsentFile: null,
      signedConsentFileName: page1.consent_file_name || '',
      videoConsentRecorded: Boolean(page1.video_consent_recorded),
    },
  };
}

function CaseSheet() {
  const [formData, setFormData] = useState(initialFormData);
  const [errors, setErrors] = useState({});
  const [caseSheetId, setCaseSheetId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [readOnly, setReadOnly] = useState(false);
  const [initialConsent, setInitialConsent] = useState(null);

  const navigate = useNavigate();
  const location = useLocation();
  const isViewMode = new URLSearchParams(location.search).get('mode') === 'view';
  const isHydratingRef = useRef(true);
  const hasUserEditedRef = useRef(false);

  useEffect(() => { window.scrollTo({ top: 0, behavior: 'smooth' }); }, []);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const patientId    = params.get('patient_id');
    const appointmentId = params.get('appointment_id');
    const casesheetId  = params.get('casesheet_id');
    const mode         = params.get('mode'); // 'edit' or null (view)

    const init = async () => {
      try {
        let csId = casesheetId;

        if (!csId && patientId && appointmentId) {
          // New or existing casesheet for this appointment
          const json = await api('/casesheets', {
            method: 'POST',
            body: JSON.stringify({ patient_id: patientId, appointment_id: appointmentId }),
          });
          if (!json.success) throw new Error(json.message);
          csId = json.caseSheetId;
        }

        if (!csId) { setLoading(false); return; }

        setCaseSheetId(csId);

        const json = await api(`/doctor/casesheets/${csId}`);
        if (!json.success) throw new Error(json.message);

        // Lock editing once submitted to HOD — Approved always locks,
        // Waiting only locks if page3 exists (meaning doctor already submitted, not just created)
        const csStatus = json.data.status;
        const hasPage3 = Boolean(json.data.page3);
        const isLocked = csStatus === 'Approved' || (csStatus === 'Waiting' && hasPage3);
        setReadOnly(isLocked || (!!casesheetId && mode !== 'edit'));

        setFormData(dbToForm(json.data));
        setInitialConsent(json.data.consent || null);
      } catch (err) {
        console.error(err);
        alert('Unable to load case sheet. Please try again.');
      } finally {
        setLoading(false);
        isHydratingRef.current = false;
      }
    };

    init();
  }, [location.search]);

  // --- updaters ---
  const updatePatientInfo = (field, value) => {
    hasUserEditedRef.current = true;
    setFormData(prev => ({ ...prev, patientInfo: { ...prev.patientInfo, [field]: value } }));
  };
  const updateVitals = (field, value) => {
    hasUserEditedRef.current = true;
    setFormData(prev => ({ ...prev, vitals: { ...prev.vitals, [field]: value } }));
  };
  const updatePainScore       = v => { hasUserEditedRef.current = true; setFormData(p => ({ ...p, painScore: v })); };
  const updateConsultation    = (f, v) => { hasUserEditedRef.current = true; setFormData(p => ({ ...p, consultation: { ...p.consultation, [f]: v } })); };
  const updateAllergy         = (f, v) => { hasUserEditedRef.current = true; setFormData(p => ({ ...p, allergy: { ...p.allergy, [f]: v } })); };
  const updatePresentComplaints = v => { hasUserEditedRef.current = true; setFormData(p => ({ ...p, presentComplaints: v })); };
  const updatePersonalHistory = list => { hasUserEditedRef.current = true; setFormData(p => ({ ...p, personalHistory: list })); };
  const updateOtherHabit      = v => { hasUserEditedRef.current = true; setFormData(p => ({ ...p, otherHabit: v })); };
  const updateNutritionalStatus = v => { hasUserEditedRef.current = true; setFormData(p => ({ ...p, nutritionalStatus: v })); };
  const updatePastHistoryDiseases = (disease, checked) => {
    hasUserEditedRef.current = true;
    setFormData(p => ({ ...p, pastHistory: { ...p.pastHistory, diseases: { ...p.pastHistory.diseases, [disease]: checked } } }));
  };
  const updatePastHistoryField = (f, v) => { hasUserEditedRef.current = true; setFormData(p => ({ ...p, pastHistory: { ...p.pastHistory, [f]: v } })); };
  const updateOtherDisease    = v => { hasUserEditedRef.current = true; setFormData(p => ({ ...p, pastHistory: { ...p.pastHistory, otherDisease: v } })); };
  const updateHospitalizations = list => { hasUserEditedRef.current = true; setFormData(p => ({ ...p, pastHistory: { ...p.pastHistory, hospitalizations: list } })); };
  const updateSurgeries       = list => { hasUserEditedRef.current = true; setFormData(p => ({ ...p, pastHistory: { ...p.pastHistory, surgeries: list } })); };
  const updateMenstrualHistory = (f, v) => { hasUserEditedRef.current = true; setFormData(p => ({ ...p, menstrualHistory: { ...p.menstrualHistory, [f]: v } })); };
  const updateConsentEvidence  = (f, v) => { hasUserEditedRef.current = true; setFormData(p => ({ ...p, consentEvidence: { ...p.consentEvidence, [f]: v } })); };

  // --- save to real backend ---
  const savePage1 = async () => {
    if (!caseSheetId) throw new Error('No casesheet ID');
    const { patientInfo, vitals, painScore, allergy, presentComplaints, personalHistory,
            otherHabit, nutritionalStatus, pastHistory, menstrualHistory, consentEvidence } = formData;

    await api(`/casesheets/${caseSheetId}/page1`, {
      method: 'PUT',
      body: JSON.stringify({
        chief_complaint:              presentComplaints,
        type_of_case:                 patientInfo.typeOfCase || 'General',
        referred_in:                  patientInfo.referredIn ? 1 : 0,
        referred_out:                 0,
        referred_in_details:          patientInfo.referredInDetails,
        height:                       vitals.height,
        weight:                       vitals.weight,
        bmi:                          vitals.bmi,
        spo2:                         vitals.spo2,
        pulse:                        vitals.pulse,
        blood_pressure:               vitals.bloodPressure,
        temperature:                  vitals.temperature,
        respiratory_rate:             vitals.respiratoryRate,
        pain_score:                   painScore,
        has_allergy:                  allergy.hasAllergy === 'Yes' ? 1 : 0,
        allergy_details:              allergy.details,
        present_complaints:           presentComplaints,
        personal_history:             personalHistory,
        other_habit:                  otherHabit,
        nutritional_status:           nutritionalStatus,
        past_diseases:                pastHistory.diseases,
        other_disease:                pastHistory.otherDisease,
        has_previous_hospitalization: pastHistory.hasPreviousHospitalization === 'Yes' ? 1 : 0,
        has_previous_surgery:         pastHistory.hasPreviousSurgery === 'Yes' ? 1 : 0,
        hospitalizations:             pastHistory.hospitalizations,
        surgeries:                    pastHistory.surgeries,
        menstrual_type:               menstrualHistory.type,
        lmp_date:                     menstrualHistory.lmpDate || null,
        consent_file_name:            consentEvidence.signedConsentFileName,
        video_consent_recorded:       consentEvidence.videoConsentRecorded ? 1 : 0,
      }),
    });
  };

  const validate = () => {
    const newErrors = {};
    const { patientInfo, vitals } = formData;
    if (!patientInfo.patientId.trim()) newErrors.patientId = 'Patient ID is required.';
    if (!vitals.height)                newErrors.height = 'Height is required.';
    if (!vitals.weight)                newErrors.weight = 'Weight is required.';
    if (!vitals.spo2)                  newErrors.spo2 = 'SpO2 is required.';
    if (!vitals.pulse)                 newErrors.pulse = 'Pulse is required.';
    if (!vitals.bloodPressure.trim())  newErrors.bloodPressure = 'Blood Pressure is required.';
    if (!formData.allergy.hasAllergy)  newErrors.allergy = 'Allergy history is required.';
    if (formData.allergy.hasAllergy === 'Yes' && !formData.allergy.details.trim()) {
      newErrors.allergyDetails = 'Please describe the allergy.';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!validate()) { alert('Please fix the errors first.'); return; }
    try {
      await savePage1();
      alert('Page 1 saved successfully!');
    } catch (err) {
      console.error(err);
      alert('Failed to save. Please try again.');
    }
  };

  const handleNext = async () => {
    if (!validate()) { alert('Please fill all required fields before proceeding.'); return; }
    try {
      await savePage1();
      navigate(`${patientManagementPath('casesheet/page2')}?casesheet_id=${caseSheetId}&mode=edit`);
    } catch (err) {
      console.error(err);
      alert('Failed to save before proceeding.');
    }
  };

  const handleCaseHistory = () => {
    const dbId = formData.patientInfo.patientDbId || formData.patientInfo.patientId;
    const url = `${patientManagementPath('past-history')}?patient_id=${dbId}${caseSheetId ? `&exclude=${caseSheetId}` : ''}`;
    navigate(url);
  };

  if (loading) return <div style={{ padding: 32 }}>Loading...</div>;

  return (
    <div className="case-sheet-container">
      <form onSubmit={handleSave}>
        <Header />
        <AllergyAlert allergy={formData.allergy} />
        <PatientInfo data={formData.patientInfo} onChange={readOnly ? undefined : updatePatientInfo} errors={errors} />
        <VitalSigns data={formData.vitals} onChange={readOnly ? undefined : updateVitals} errors={errors} />
        <PainScale data={formData.painScore} onChange={readOnly ? undefined : updatePainScore} />
        <ConsultationInfo data={formData.consultation} onChange={readOnly ? undefined : updateConsultation} />
        <AllergySection data={formData.allergy} onChange={readOnly ? undefined : updateAllergy} />
        <PresentComplaints data={formData.presentComplaints} onChange={readOnly ? undefined : updatePresentComplaints} />

        <PastHistory
          diseases={formData.pastHistory.diseases}
          otherDisease={formData.pastHistory.otherDisease}
          onDiseaseChange={readOnly ? undefined : updatePastHistoryDiseases}
          onOtherDiseaseChange={readOnly ? undefined : updateOtherDisease}
          hasPreviousHospitalization={formData.pastHistory.hasPreviousHospitalization}
          hasPreviousSurgery={formData.pastHistory.hasPreviousSurgery}
          hospitalizations={formData.pastHistory.hospitalizations}
          surgeries={formData.pastHistory.surgeries}
          onHospitalizationChange={readOnly ? undefined : updateHospitalizations}
          onSurgeryChange={readOnly ? undefined : updateSurgeries}
          onFieldChange={readOnly ? undefined : updatePastHistoryField}
        />

        {formData.patientInfo.gender === 'Female' && (
          <MenstrualHistory data={formData.menstrualHistory} onChange={readOnly ? undefined : updateMenstrualHistory} />
        )}

        <PersonalHistory
          data={formData.personalHistory}
          otherHabit={formData.otherHabit}
          onChange={readOnly ? undefined : updatePersonalHistory}
          onOtherHabitChange={readOnly ? undefined : updateOtherHabit}
        />

        <NutritionalStatus data={formData.nutritionalStatus} onChange={readOnly ? undefined : updateNutritionalStatus} />

        <ConsentEvidence
          casesheetId={caseSheetId}
          readOnly={readOnly}
          initialConsent={initialConsent}
          onUpload={(fileName) => updateConsentEvidence('signedConsentFileName', fileName)}
          onRemove={() => updateConsentEvidence('signedConsentFileName', '')}
        />

        {!readOnly && (
          <div className="form-submit-wrapper no-print">
            <div className="form-buttons">
              <button type="submit" className="nav-btn save-btn">Save</button>
              {!isViewMode && (
                <button type="button" className="nav-btn history-btn" onClick={handleCaseHistory}>
                  Case History
                </button>
              )}
              <button type="button" className="nav-btn next-btn" onClick={handleNext}>Next</button>
            </div>
          </div>
        )}

        {readOnly && (
          <div className="form-submit-wrapper no-print">
            <div className="form-buttons">
              {!isViewMode && (
                <button type="button" className="nav-btn history-btn" onClick={handleCaseHistory}>
                  Case History
                </button>
              )}
              <button type="button" className="nav-btn next-btn"
                onClick={() => navigate(`${patientManagementPath('casesheet/page2')}?casesheet_id=${caseSheetId}&mode=view`)}>
                Next
              </button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}

export default CaseSheet;
