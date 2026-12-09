import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Header from '../components/Header/Header';
import AllergyAlert from '../components/AllergyAlert/AllergyAlert';
import InvestigationsSection from '../components/InvestigationsSection/InvestigationsSection';
import FinalDiagnosis from '../components/FinalDiagnosis/FinalDiagnosis';
import ProblemList from '../components/ProblemList/ProblemList';
import TreatmentPlan from '../components/TreatmentPlan/TreatmentPlan';
import BeforeAfterImages from '../components/BeforeAfterImages/BeforeAfterImages';
import DoctorSignature from '../components/DoctorSignature/DoctorSignature';
import NextVisitBooking from '../components/NextVisitBooking/NextVisitBooking';
import { patientManagementPath } from '../../routes';
import api from '../../../../utils/api';

const initialPage3Data = {
  investigations: '',
  finalDiagnosis: '',
  problemList: '',
  treatmentPlan: '',
  images: { before: null, after: null },
  nextVisitDate: '',
  referredOut: false,
  referralDetails: '',
};

const CaseSheetPage3 = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const [caseSheetId, setCaseSheetId] = useState(null);
  const [page3Data, setPage3Data] = useState(initialPage3Data);
  const [allergy, setAllergy] = useState(null);
  const [loading, setLoading] = useState(true);
  const [readOnly, setReadOnly] = useState(false);
  const [patientDbId, setPatientDbId] = useState(null);
  const [doctorId, setDoctorId] = useState(null);
  const [nextVisitSlot, setNextVisitSlot] = useState(null);
  const [caseImages, setCaseImages] = useState([]);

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
        const { page1, page3 } = json.data;

        setPatientDbId(json.data.patient_id || null);
        setDoctorId(json.data.doctor_id || null);
        setNextVisitSlot(json.data.nextVisitSlot || null);
        setCaseImages(json.data.images || []);

        if (page1) {
          setAllergy({ hasAllergy: page1.has_allergy ? 'Yes' : 'No', details: page1.allergy_details || '' });
        }

        if (page3) {
          setPage3Data({
            investigations:  page3.investigations || '',
            finalDiagnosis:  page3.final_diagnosis || '',
            problemList:     page3.problem_list || '',
            treatmentPlan:   page3.treatment_plan || '',
            images: {
              before: page3.before_image_name || null,
              after:  page3.after_image_name  || null,
            },
            nextVisitDate:   page3.next_visit_date ? String(page3.next_visit_date).slice(0, 10) : '',
            referredOut:     false,
            referralDetails: page3.referral_details || '',
          });
        }
      })
      .catch((e) => { console.error(e); alert('Unable to load Page 3 data.'); })
      .finally(() => setLoading(false));
  }, [location.search]);

  const updateField = (field, value) => setPage3Data(prev => ({ ...prev, [field]: value }));

  const savePage3 = async () => {
    if (!caseSheetId) throw new Error('Casesheet ID missing');
    const json = await api(`/casesheets/${caseSheetId}/page3`, {
      method: 'PUT',
      body: JSON.stringify({
        investigations:   page3Data.investigations,
        final_diagnosis:  page3Data.finalDiagnosis,
        problem_list:     page3Data.problemList,
        treatment_plan:   page3Data.treatmentPlan,
        next_visit_date:  page3Data.nextVisitDate || null,
        referral_details: page3Data.referralDetails,
      }),
    });
    if (!json.success) throw new Error(json.message);
  };

  const handleSave = async () => {
    try {
      await savePage3();
      alert('Page 3 saved and submitted for HOD approval!');
    } catch (e) {
      console.error(e);
      alert('Failed to save Page 3. Please try again.');
    }
  };

  const handlePrescription = async () => {
    try {
      await savePage3();
      navigate(patientManagementPath(`prescription/${caseSheetId}`));
    } catch (e) {
      console.error(e);
      alert('Failed to save before opening prescription.');
    }
  };

  const handlePrevious = () => {
    navigate(`${patientManagementPath('casesheet/page2')}?casesheet_id=${caseSheetId}${readOnly ? '&mode=view' : ''}`);
  };

  if (loading) return <div style={{ padding: 32 }}>Loading...</div>;

  return (
    <div className="case-sheet-container">
      <Header />
      <AllergyAlert allergy={allergy} />

      <InvestigationsSection data={page3Data.investigations} onChange={readOnly ? undefined : (val) => updateField('investigations', val)} />
      <FinalDiagnosis data={page3Data.finalDiagnosis} onChange={readOnly ? undefined : (val) => updateField('finalDiagnosis', val)} />
      <ProblemList data={page3Data.problemList} onChange={readOnly ? undefined : (val) => updateField('problemList', val)} />
      <TreatmentPlan data={page3Data.treatmentPlan} onChange={readOnly ? undefined : (val) => updateField('treatmentPlan', val)} />

      <BeforeAfterImages
        casesheetId={caseSheetId}
        readOnly={readOnly}
        initialImages={caseImages}
      />

      <NextVisitBooking
        patientDbId={patientDbId}
        doctorId={doctorId}
        readOnly={readOnly}
        initialDate={page3Data.nextVisitDate || ''}
        initialSlot={nextVisitSlot}
        onBooked={(date) => { updateField('nextVisitDate', date); setNextVisitSlot(null); }}
      />

      <DoctorSignature
        referredOut={Boolean(page3Data.referredOut)}
        referralDetails={page3Data.referralDetails || ''}
        onReferredOutChange={readOnly ? undefined : (checked) => setPage3Data(prev => ({ ...prev, referredOut: checked, referralDetails: checked ? prev.referralDetails : '' }))}
        onReferralDetailsChange={readOnly ? undefined : (val) => updateField('referralDetails', val)}
      />

      <div className="page-nav-group">
        <div className="form-buttons">
          <button type="button" className="nav-btn prev-btn" onClick={handlePrevious}>Previous Page</button>
          {readOnly ? (
            <button
              type="button"
              className="nav-btn next-btn"
              onClick={() => navigate(`${patientManagementPath(`prescription/${caseSheetId}`)}?mode=view`)}
            >
              View Prescription
            </button>
          ) : (
            <>
              <button type="button" className="nav-btn save-btn" onClick={handleSave}>Save</button>
              <button type="button" className="nav-btn next-btn" onClick={handlePrescription}>Prescription</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default CaseSheetPage3;
