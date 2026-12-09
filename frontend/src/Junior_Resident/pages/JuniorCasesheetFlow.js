import React, { useState, useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import JuniorSidebar from "../components/JuniorSidebar";
import api from "../../utils/api";
import "../styles/Junior.css";

/* ── reuse the exact same casesheet building blocks Doctor/Senior use ── */
import "../../Doctor_dashboard/Patient_Management/CaseSheet_Prescription/styles/global.css";
import Header from "../../Doctor_dashboard/Patient_Management/CaseSheet_Prescription/components/Header/Header";
import AllergyAlert from "../../Doctor_dashboard/Patient_Management/CaseSheet_Prescription/components/AllergyAlert/AllergyAlert";
import PatientInfo from "../../Doctor_dashboard/Patient_Management/CaseSheet_Prescription/components/PatientInfo/PatientInfo";
import VitalSigns from "../../Doctor_dashboard/Patient_Management/CaseSheet_Prescription/components/VitalSigns/VitalSigns";
import PainScale from "../../Doctor_dashboard/Patient_Management/CaseSheet_Prescription/components/PainScale/PainScale";
import ConsultationInfo from "../../Doctor_dashboard/Patient_Management/CaseSheet_Prescription/components/ConsultationInfo/ConsultationInfo";
import AllergySection from "../../Doctor_dashboard/Patient_Management/CaseSheet_Prescription/components/AllergySection/AllergySection";
import PresentComplaints from "../../Doctor_dashboard/Patient_Management/CaseSheet_Prescription/components/PresentComplaints/PresentComplaints";
import PastHistory from "../../Doctor_dashboard/Patient_Management/CaseSheet_Prescription/components/PastHistory/PastHistory";
import MenstrualHistory from "../../Doctor_dashboard/Patient_Management/CaseSheet_Prescription/components/MenstrualHistory/MenstrualHistory";
import PersonalHistory from "../../Doctor_dashboard/Patient_Management/CaseSheet_Prescription/components/PersonalHistory/PersonalHistory";
import NutritionalStatus from "../../Doctor_dashboard/Patient_Management/CaseSheet_Prescription/components/NutritionalStatus/NutritionalStatus";
import ConsentEvidence from "../../Doctor_dashboard/Patient_Management/CaseSheet_Prescription/components/ConsentEvidence/ConsentEvidence";
import DentalHistory from "../../Doctor_dashboard/Patient_Management/CaseSheet_Prescription/components/DentalHistory/DentalHistory";
import HabitsSection from "../../Doctor_dashboard/Patient_Management/CaseSheet_Prescription/components/HabitsSection/HabitsSection";
import ClinicalExamination from "../../Doctor_dashboard/Patient_Management/CaseSheet_Prescription/components/ClinicalExamination/ClinicalExamination";
import IntraoralFindings from "../../Doctor_dashboard/Patient_Management/CaseSheet_Prescription/components/IntraoralFindings/IntraoralFindings";
import PeriodontalStatus from "../../Doctor_dashboard/Patient_Management/CaseSheet_Prescription/components/PeriodontalStatus/PeriodontalStatus";
import OcclusionSection from "../../Doctor_dashboard/Patient_Management/CaseSheet_Prescription/components/OcclusionSection/OcclusionSection";
import OtherFindings from "../../Doctor_dashboard/Patient_Management/CaseSheet_Prescription/components/OtherFindings/OtherFindings";
import ProvisionalDiagnosis from "../../Doctor_dashboard/Patient_Management/CaseSheet_Prescription/components/ProvisionalDiagnosis/ProvisionalDiagnosis";
import InvestigationsSection from "../../Doctor_dashboard/Patient_Management/CaseSheet_Prescription/components/InvestigationsSection/InvestigationsSection";
import FinalDiagnosis from "../../Doctor_dashboard/Patient_Management/CaseSheet_Prescription/components/FinalDiagnosis/FinalDiagnosis";
import ProblemList from "../../Doctor_dashboard/Patient_Management/CaseSheet_Prescription/components/ProblemList/ProblemList";
import TreatmentPlan from "../../Doctor_dashboard/Patient_Management/CaseSheet_Prescription/components/TreatmentPlan/TreatmentPlan";
import DoctorSignature from "../../Doctor_dashboard/Patient_Management/CaseSheet_Prescription/components/DoctorSignature/DoctorSignature";
import BeforeAfterImages from "../../Doctor_dashboard/Patient_Management/CaseSheet_Prescription/components/BeforeAfterImages/BeforeAfterImages";
import NextVisitBooking from "../../Doctor_dashboard/Patient_Management/CaseSheet_Prescription/components/NextVisitBooking/NextVisitBooking";
import "../../Doctor_dashboard/Patient_Management/CaseSheet_Prescription/pages/Prescription/Prescription.css";

const STEPS = ["Page 1 — Patient Info", "Page 2 — Clinical", "Page 3 — Diagnosis", "Prescription"];

const COMPLETE_INSTRUCTION =
  "Intake approved. Once you've performed the treatment, add before/after photos and the next visit date (if any) to complete this case.";

const initialFormData = {
  patientInfo: {
    patientId: "", patientDbId: null, fullName: "", dob: "", age: "", gender: "",
    mobile: "", email: "", address: "", typeOfCase: "", referredIn: false, referredInDetails: "",
  },
  vitals: { height: "", weight: "", bmi: "", spo2: "", pulse: "", bloodPressure: "", temperature: "", respiratoryRate: "" },
  painScore: "",
  consultation: { date: "", time: "", doctor: "" },
  allergy: { hasAllergy: "", details: "" },
  presentComplaints: "",
  personalHistory: [],
  otherHabit: "",
  nutritionalStatus: "",
  pastHistory: {
    diseases: {
      HTN: false, CAD: false, DM: false, COPD: false, APD: false,
      "Seizure Disorder": false, CKD: false, "Thyroid Disorder": false, Others: false,
    },
    hasPreviousHospitalization: "", hospitalizations: [],
    hasPreviousSurgery: "", surgeries: [], otherDisease: "",
  },
  menstrualHistory: { type: "", lmpDate: "" },
  consentEvidence: { signedConsentFile: null, signedConsentFileName: "", videoConsentRecorded: false },
};

const initialPage2Data = {
  dentalHistory: "", habits: "",
  clinicalExamination: { softTissue: "", hardTissue: "", tmj: "" },
  intraoralFindings: { selectedTeeth: [], toothNotes: {} },
  periodontalStatus: "", occlusion: "",
  otherFindings: { findings: "", xrayFileName: "" },
  provisionalDiagnosis: "",
};

const initialPage3Data = {
  investigations: "", finalDiagnosis: "", problemList: "", treatmentPlan: "",
  referredOut: false, referralDetails: "",
};

const emptyMedRow = {
  type: "", name: "",
  dosage: { M: false, AN: false, E: false, N: false },
  quantityPerIntake: "", food: "", duration: "", notes: "",
};

const MEDICINE_OPTIONS = [
  "Paracetamol", "Amoxicillin", "Ibuprofen", "Cetirizine",
  "Metformin", "Aspirin", "Azithromycin", "Omeprazole",
];

const foodFromDb = (f) => (f === "Before" ? "BF" : f === "After" ? "AF" : f === "With" ? "With" : "");

// Map the backend's flat casesheet row into the same nested shapes Doctor's
// own CaseSheet.js / CaseSheetPage2.js / CaseSheetPage3.js already use.
function mapDbToJuniorState(cs) {
  const page1 = cs.page1 || {};
  const page2Raw = cs.page2 || {};
  const page3Raw = cs.page3 || {};
  const address = [cs.door_no, cs.street, cs.city, cs.state, cs.postal_code, cs.country].filter(Boolean).join(", ");

  const pastDiseases = page1.past_diseases
    ? (typeof page1.past_diseases === "string" ? JSON.parse(page1.past_diseases) : page1.past_diseases)
    : {};
  const personalHistory = page1.personal_history
    ? (typeof page1.personal_history === "string" ? JSON.parse(page1.personal_history) : page1.personal_history)
    : [];
  const toothFindings = page2Raw.tooth_findings
    ? (typeof page2Raw.tooth_findings === "string" ? JSON.parse(page2Raw.tooth_findings) : page2Raw.tooth_findings)
    : { selectedTeeth: [], toothNotes: {} };

  const formData = {
    patientInfo: {
      patientId: cs.formatted_patient_id || String(cs.patient_id),
      patientDbId: cs.patient_id,
      fullName: `${cs.first_name || ""} ${cs.last_name || ""}`.trim(),
      dob: cs.dob ? String(cs.dob).slice(0, 10) : "",
      age: "",
      gender: cs.gender || "",
      mobile: cs.phone || "",
      email: cs.email || "",
      address,
      typeOfCase: cs.type_of_case || "",
      referredIn: Boolean(cs.referred_in),
      referredInDetails: page1.referred_in_details || "",
    },
    vitals: {
      height: page1.height || "", weight: page1.weight || "", bmi: page1.bmi || "",
      spo2: page1.spo2 || "", pulse: page1.pulse || "", bloodPressure: page1.blood_pressure || "",
      temperature: page1.temperature || "", respiratoryRate: page1.respiratory_rate || "",
    },
    painScore: page1.pain_score || "",
    consultation: {
      date: cs.consultation_date ? String(cs.consultation_date).slice(0, 10) : "",
      time: cs.consultation_time || "",
      doctor: cs.doctorName || "",
    },
    allergy: {
      hasAllergy: page1.has_allergy != null ? (page1.has_allergy ? "Yes" : "No") : "",
      details: page1.allergy_details || "",
    },
    presentComplaints: page1.present_complaints || cs.chief_complaint || "",
    personalHistory,
    otherHabit: page1.other_habit || "",
    nutritionalStatus: page1.nutritional_status || "",
    pastHistory: {
      diseases: {
        HTN: false, CAD: false, DM: false, COPD: false, APD: false,
        "Seizure Disorder": false, CKD: false, "Thyroid Disorder": false, Others: false,
        ...pastDiseases,
      },
      hasPreviousHospitalization: page1.has_previous_hospitalization != null
        ? (page1.has_previous_hospitalization ? "Yes" : "No") : "",
      hospitalizations: (cs.hospitalizations || []).map((h) => ({
        hospital_name: h.hospital_name, purpose: h.purpose, treatment_done: h.treatment_done,
      })),
      hasPreviousSurgery: page1.has_previous_surgery != null
        ? (page1.has_previous_surgery ? "Yes" : "No") : "",
      surgeries: (cs.surgeries || []).map((s) => ({
        surgery_name: s.surgery_name, age_during_surgery: s.age_during_surgery,
        year: s.year, complications: s.complications,
      })),
      otherDisease: page1.other_disease || "",
    },
    menstrualHistory: {
      type: page1.menstrual_type || "",
      lmpDate: page1.lmp_date ? String(page1.lmp_date).slice(0, 10) : "",
    },
    consentEvidence: {
      signedConsentFile: null,
      signedConsentFileName: page1.consent_file_name || "",
      videoConsentRecorded: Boolean(page1.video_consent_recorded),
    },
  };

  const page2 = {
    dentalHistory: page2Raw.dental_history || "",
    habits: page2Raw.habits_dental || "",
    clinicalExamination: {
      softTissue: page2Raw.soft_tissue || "", hardTissue: page2Raw.hard_tissue || "", tmj: page2Raw.tmj || "",
    },
    intraoralFindings: toothFindings,
    periodontalStatus: page2Raw.periodontal_status || "",
    occlusion: page2Raw.occlusion || "",
    otherFindings: { findings: page2Raw.other_clinical_findings || "", xrayFileName: page2Raw.xray_file_name || "" },
    provisionalDiagnosis: page2Raw.provisional_diagnosis || "",
  };

  const page3 = {
    investigations: page3Raw.investigations || "",
    finalDiagnosis: page3Raw.final_diagnosis || "",
    problemList: page3Raw.problem_list || "",
    treatmentPlan: page3Raw.treatment_plan || "",
    referredOut: Boolean(page3Raw.referral_details),
    referralDetails: page3Raw.referral_details || "",
  };

  let medicines = [{ ...emptyMedRow }];
  let advice = "";
  if (cs.prescription) {
    advice = cs.prescription.advice || "";
    if (cs.prescription.medicines && cs.prescription.medicines.length > 0) {
      medicines = cs.prescription.medicines.map((m) => ({
        type: m.type || "", name: m.name || "",
        dosage: { M: !!m.dosage_m, AN: !!m.dosage_an, E: !!m.dosage_e, N: !!m.dosage_n },
        quantityPerIntake: m.quantity_per_intake || "",
        food: foodFromDb(m.food),
        duration: m.duration_days != null ? String(m.duration_days) : "",
        notes: m.notes || "",
      }));
    }
  }

  return {
    formData, page2, page3, medicines, advice,
    status: cs.status, redoReason: cs.redo_reason,
    images: cs.images || [], consent: cs.consent || null,
    doctorId: cs.doctor_id || null,
  };
}

/* ═══════════════════════════════════════════ */
const JuniorCasesheetFlow = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const params = new URLSearchParams(location.search);

  const patientDbId   = params.get("patient_id");
  const appointmentId = params.get("appointment_id");
  const urlCasesheetId = params.get("casesheet_id");
  const mode = params.get("mode") || "new"; // new | edit | complete | view

  const [caseSheetId, setCaseSheetId] = useState(urlCasesheetId ? Number(urlCasesheetId) : null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [redoReason, setRedoReason] = useState("");
  const [images, setImages] = useState([]);
  const [consent, setConsent] = useState(null);
  const [ownerDoctorId, setOwnerDoctorId] = useState(null);

  const [step, setStep] = useState(0);
  const [formData, setFormData] = useState(initialFormData);
  const [page2Data, setPage2Data] = useState(initialPage2Data);
  const [page3Data, setPage3Data] = useState(initialPage3Data);
  const [errors, setErrors] = useState({});

  const [medicines, setMedicines] = useState([{ ...emptyMedRow }]);
  const [advice, setAdvice] = useState("");
  const [suggestionIndex, setSuggestionIndex] = useState(null);
  const [suggestions, setSuggestions] = useState([]);

  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const [completeNextVisit, setCompleteNextVisit] = useState("");
  const [nextVisitSlot, setNextVisitSlot] = useState(null);

  const readOnly = mode === "view";

  // Treatment session tracking
  const sessionStartedRef = useRef(false);
  const LS_KEY = `treatmentStart_${appointmentId}`;

  /* Load real data based on mode */
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setLoadError("");
      try {
        if (mode === "new") {
          let csId = caseSheetId;
          if (!csId && patientDbId && appointmentId) {
            const json = await api("/casesheets", {
              method: "POST",
              body: JSON.stringify({ patient_id: patientDbId, appointment_id: appointmentId }),
            });
            if (!json.success) throw new Error(json.message);
            csId = json.caseSheetId;
            setCaseSheetId(csId);
          }
          if (patientDbId) {
            const pjson = await api(`/patients/${patientDbId}`);
            if (pjson.success) {
              setFormData((p) => ({
                ...p,
                patientInfo: {
                  ...p.patientInfo,
                  patientId: pjson.patient_id || "",
                  patientDbId: pjson.id,
                  fullName: `${pjson.first_name || ""} ${pjson.last_name || ""}`.trim(),
                  dob: pjson.dob ? String(pjson.dob).slice(0, 10) : "",
                  gender: pjson.gender || "",
                  mobile: pjson.phone || "",
                  email: pjson.email || "",
                  address: [pjson.door_no, pjson.street, pjson.city, pjson.state, pjson.postal_code, pjson.country]
                    .filter(Boolean).join(", "),
                },
              }));
            }
          }
        } else if (caseSheetId) {
          const json = await api(`/junior/casesheets/${caseSheetId}`);
          if (!json.success) throw new Error(json.message);
          const mapped = mapDbToJuniorState(json.data);
          setFormData(mapped.formData);
          setPage2Data(mapped.page2);
          setPage3Data(mapped.page3);
          setMedicines(mapped.medicines);
          setAdvice(mapped.advice);
          setRedoReason(mapped.redoReason || "");
          setImages(mapped.images);
          setConsent(mapped.consent);
          setOwnerDoctorId(mapped.doctorId);
        }
      } catch (err) {
        console.error(err);
        setLoadError("Unable to load case sheet. Please try again.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [mode, caseSheetId]); // eslint-disable-line

  /* Start treatment session when intake opens (new/edit modes only) */
  useEffect(() => {
    if (mode === "view" || mode === "complete" || !appointmentId || sessionStartedRef.current) return;
    sessionStartedRef.current = true;

    const start = async () => {
      try {
        const res = await api("/treatment/start", {
          method: "POST",
          body: JSON.stringify({
            appointment_id: Number(appointmentId),
            patient_id: Number(patientDbId) || 0,
            patient_name: formData.patientInfo.fullName || undefined,
            casesheet_label: caseSheetId ? `CS-${caseSheetId}` : `APPT-${appointmentId}`,
          }),
        });
        if (res?.success && !localStorage.getItem(LS_KEY)) {
          localStorage.setItem(LS_KEY, new Date(res.session.started_at).toISOString());
        }
      } catch (_) {
        if (!localStorage.getItem(LS_KEY)) {
          localStorage.setItem(LS_KEY, new Date().toISOString());
        }
      }
    };
    start();
  }, [appointmentId, mode]); // eslint-disable-line

  /* ── Page 1 updaters ── */
  const updatePatientInfo = (f, v) => setFormData((p) => ({ ...p, patientInfo: { ...p.patientInfo, [f]: v } }));
  const updateVitals = (f, v) => setFormData((p) => ({ ...p, vitals: { ...p.vitals, [f]: v } }));
  const updatePainScore = (v) => setFormData((p) => ({ ...p, painScore: v }));
  const updateConsultation = (f, v) => setFormData((p) => ({ ...p, consultation: { ...p.consultation, [f]: v } }));
  const updateAllergy = (f, v) => setFormData((p) => ({ ...p, allergy: { ...p.allergy, [f]: v } }));
  const updatePresentComplaints = (v) => setFormData((p) => ({ ...p, presentComplaints: v }));
  const updatePersonalHistory = (list) => setFormData((p) => ({ ...p, personalHistory: list }));
  const updateOtherHabit = (v) => setFormData((p) => ({ ...p, otherHabit: v }));
  const updateNutritionalStatus = (v) => setFormData((p) => ({ ...p, nutritionalStatus: v }));
  const updatePastHistoryDiseases = (disease, checked) =>
    setFormData((p) => ({ ...p, pastHistory: { ...p.pastHistory, diseases: { ...p.pastHistory.diseases, [disease]: checked } } }));
  const updatePastHistoryField = (f, v) => setFormData((p) => ({ ...p, pastHistory: { ...p.pastHistory, [f]: v } }));
  const updateOtherDisease = (v) => setFormData((p) => ({ ...p, pastHistory: { ...p.pastHistory, otherDisease: v } }));
  const updateHospitalizations = (list) => setFormData((p) => ({ ...p, pastHistory: { ...p.pastHistory, hospitalizations: list } }));
  const updateSurgeries = (list) => setFormData((p) => ({ ...p, pastHistory: { ...p.pastHistory, surgeries: list } }));
  const updateMenstrualHistory = (f, v) => setFormData((p) => ({ ...p, menstrualHistory: { ...p.menstrualHistory, [f]: v } }));
  const updateConsentEvidence = (f, v) => setFormData((p) => ({ ...p, consentEvidence: { ...p.consentEvidence, [f]: v } }));

  /* ── Page 2 updaters ── */
  const updatePage2Field = (field, value) => setPage2Data((prev) => ({ ...prev, [field]: value }));
  const updateClinical = (field, value) => setPage2Data((prev) => ({ ...prev, clinicalExamination: { ...prev.clinicalExamination, [field]: value } }));
  const updateIntraoral = (field, value) => setPage2Data((prev) => ({ ...prev, intraoralFindings: { ...prev.intraoralFindings, [field]: value } }));
  const updateOtherFindings = (field, value) => setPage2Data((prev) => ({ ...prev, otherFindings: { ...prev.otherFindings, [field]: value } }));

  /* ── Page 3 updaters ── */
  const updatePage3Field = (field, value) => setPage3Data((prev) => ({ ...prev, [field]: value }));

  /* ── Prescription helpers ── */
  const rxCalcTotal = (dosage, days, qty) => {
    const times = Object.values(dosage).filter(Boolean).length;
    return Math.ceil(times * (parseInt(days) || 0) * (parseFloat(qty) || 0));
  };
  const rxHandleChange = (i, field, value) => {
    setMedicines((prev) => { const next = [...prev]; next[i] = { ...next[i], [field]: value }; return next; });
  };
  const rxToggleDosage = (i, time) => {
    setMedicines((prev) => {
      const next = [...prev];
      next[i] = { ...next[i], dosage: { ...next[i].dosage, [time]: !next[i].dosage[time] } };
      return next;
    });
  };
  const rxHandleName = (i, value) => {
    rxHandleChange(i, "name", value);
    setSuggestions(MEDICINE_OPTIONS.filter((m) => m.toLowerCase().includes(value.toLowerCase())));
    setSuggestionIndex(i);
  };
  const rxSelectSuggestion = (i, value) => {
    rxHandleChange(i, "name", value);
    setSuggestions([]);
    setSuggestionIndex(null);
  };

  const finishTreatmentSession = async () => {
    if (!appointmentId) return;
    try { await api(`/treatment/complete/${appointmentId}`, { method: "PUT" }); } catch (_) {}
    try { localStorage.removeItem(LS_KEY); } catch (_) {}
  };

  const validatePage1 = () => {
    const newErrors = {};
    const { patientInfo, vitals, allergy } = formData;
    if (!patientInfo.patientId.trim()) newErrors.patientId = "Patient ID is required.";
    if (!vitals.height) newErrors.height = "Height is required.";
    if (!vitals.weight) newErrors.weight = "Weight is required.";
    if (!vitals.spo2) newErrors.spo2 = "SpO2 is required.";
    if (!vitals.pulse) newErrors.pulse = "Pulse is required.";
    if (!vitals.bloodPressure.trim()) newErrors.bloodPressure = "Blood Pressure is required.";
    if (!allergy.hasAllergy) newErrors.allergy = "Allergy history is required.";
    if (allergy.hasAllergy === "Yes" && !allergy.details.trim()) newErrors.allergyDetails = "Please describe the allergy.";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const savePage1 = async () => {
    const { patientInfo, vitals, painScore, allergy, presentComplaints, personalHistory,
            otherHabit, nutritionalStatus, pastHistory, menstrualHistory, consentEvidence } = formData;

    await api(`/casesheets/${caseSheetId}/page1`, {
      method: "PUT",
      body: JSON.stringify({
        chief_complaint: presentComplaints,
        type_of_case: patientInfo.typeOfCase || "General",
        referred_in: patientInfo.referredIn ? 1 : 0,
        referred_out: 0,
        referred_in_details: patientInfo.referredInDetails,
        height: vitals.height, weight: vitals.weight, bmi: vitals.bmi,
        spo2: vitals.spo2, pulse: vitals.pulse, blood_pressure: vitals.bloodPressure,
        temperature: vitals.temperature, respiratory_rate: vitals.respiratoryRate,
        pain_score: painScore,
        has_allergy: allergy.hasAllergy === "Yes" ? 1 : 0,
        allergy_details: allergy.details,
        present_complaints: presentComplaints,
        personal_history: personalHistory,
        other_habit: otherHabit,
        nutritional_status: nutritionalStatus,
        past_diseases: pastHistory.diseases,
        other_disease: pastHistory.otherDisease,
        has_previous_hospitalization: pastHistory.hasPreviousHospitalization === "Yes" ? 1 : 0,
        has_previous_surgery: pastHistory.hasPreviousSurgery === "Yes" ? 1 : 0,
        hospitalizations: pastHistory.hospitalizations,
        surgeries: pastHistory.surgeries,
        menstrual_type: menstrualHistory.type,
        lmp_date: menstrualHistory.lmpDate || null,
        consent_file_name: consentEvidence.signedConsentFileName,
        video_consent_recorded: consentEvidence.videoConsentRecorded ? 1 : 0,
      }),
    });
  };

  const savePage2 = async () => {
    const { dentalHistory, habits, clinicalExamination, intraoralFindings,
            periodontalStatus, occlusion, otherFindings, provisionalDiagnosis } = page2Data;

    await api(`/casesheets/${caseSheetId}/page2`, {
      method: "PUT",
      body: JSON.stringify({
        dental_history: dentalHistory,
        habits_dental: habits,
        soft_tissue: clinicalExamination.softTissue,
        hard_tissue: clinicalExamination.hardTissue,
        tmj: clinicalExamination.tmj,
        tooth_findings: intraoralFindings,
        periodontal_status: periodontalStatus,
        occlusion,
        other_clinical_findings: otherFindings.findings,
        xray_file_name: otherFindings.xrayFileName,
        provisional_diagnosis: provisionalDiagnosis,
      }),
    });
  };

  const savePage3 = async () => {
    await api(`/casesheets/${caseSheetId}/page3`, {
      method: "PUT",
      body: JSON.stringify({
        investigations: page3Data.investigations,
        final_diagnosis: page3Data.finalDiagnosis,
        problem_list: page3Data.problemList,
        treatment_plan: page3Data.treatmentPlan,
        referral_details: page3Data.referredOut ? page3Data.referralDetails : null,
      }),
    });
  };

  const savePrescription = async () => {
    await api(`/prescriptions/${caseSheetId}`, {
      method: "PUT",
      body: JSON.stringify({
        advice,
        medicines: medicines.filter((m) => m.name.trim()),
      }),
    });
  };

  const handleNext = async () => {
    setSubmitError("");
    if (readOnly) { setStep((s) => s + 1); return; }
    try {
      if (step === 0) {
        if (!validatePage1()) { setSubmitError("Please fix the highlighted fields before continuing."); return; }
        await savePage1();
      } else if (step === 1) {
        await savePage2();
      } else if (step === 2) {
        await savePage3();
      }
      setStep((s) => s + 1);
    } catch (err) {
      console.error(err);
      setSubmitError("Failed to save. Please try again.");
    }
  };

  const handlePrev = () => setStep((s) => s - 1);

  const handleSubmitFinal = async () => {
    setSubmitting(true);
    setSubmitError("");
    try {
      await savePrescription();
      await finishTreatmentSession();
      setSubmitted(true);
    } catch (err) {
      console.error(err);
      setSubmitError("Unable to submit. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCompleteCase = async () => {
    setSubmitting(true);
    setSubmitError("");
    try {
      await api(`/junior/casesheets/${caseSheetId}/complete`, {
        method: "PATCH",
        body: JSON.stringify({ next_visit_date: completeNextVisit || null }),
      });
      setSubmitted(true);
    } catch (err) {
      setSubmitError("Unable to complete the case. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  /* ── success screen ── */
  if (submitted) {
    const msg = mode === "edit"
      ? "Case sheet resubmitted to Intermediate Doctor."
      : mode === "complete"
      ? "Case marked as completed."
      : "Case sheet submitted to Intermediate Doctor for review.";

    return (
      <div className="jr-layout">
        <JuniorSidebar />
        <div className="jr-main">
          <div className="jr-success">
            <div className="jr-success-icon">✓</div>
            <h2>Submitted Successfully</h2>
            <p>{msg}</p>
            <button className="jr-attend-btn" onClick={() => navigate("/junior-dashboard/my-casesheets")}>
              Go to My Casesheets
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="jr-layout">
        <JuniorSidebar />
        <div className="jr-main"><p>Loading case sheet...</p></div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="jr-layout">
        <JuniorSidebar />
        <div className="jr-main"><p>{loadError}</p></div>
      </div>
    );
  }

  /* ── page content, using the real casesheet components ── */
  const renderPage1 = () => (
    <div className="case-sheet-container">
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
      {formData.patientInfo.gender === "Female" && (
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
        initialConsent={consent}
        onUpload={(fileName) => updateConsentEvidence("signedConsentFileName", fileName)}
        onRemove={() => updateConsentEvidence("signedConsentFileName", "")}
      />
    </div>
  );

  const renderPage2 = () => (
    <div className="case-sheet-container">
      <Header />
      <AllergyAlert allergy={formData.allergy} />
      <DentalHistory data={page2Data.dentalHistory} onChange={readOnly ? undefined : (val) => updatePage2Field("dentalHistory", val)} />
      <HabitsSection data={page2Data.habits} onChange={readOnly ? undefined : (val) => updatePage2Field("habits", val)} />
      <ClinicalExamination data={page2Data.clinicalExamination} onChange={readOnly ? undefined : updateClinical} />
      <IntraoralFindings data={page2Data.intraoralFindings} onChange={readOnly ? undefined : updateIntraoral} />
      <PeriodontalStatus data={page2Data.periodontalStatus} onChange={readOnly ? undefined : (val) => updatePage2Field("periodontalStatus", val)} />
      <OcclusionSection data={page2Data.occlusion} onChange={readOnly ? undefined : (val) => updatePage2Field("occlusion", val)} />
      <OtherFindings
        data={page2Data.otherFindings}
        onChange={readOnly ? undefined : updateOtherFindings}
        patientId={formData.patientInfo.patientDbId}
        consultationDate={formData.consultation.date}
      />
      <ProvisionalDiagnosis data={page2Data.provisionalDiagnosis} onChange={readOnly ? undefined : (val) => updatePage2Field("provisionalDiagnosis", val)} />
    </div>
  );

  const renderPage3 = () => (
    <div className="case-sheet-container">
      <Header />
      <AllergyAlert allergy={formData.allergy} />
      <InvestigationsSection data={page3Data.investigations} onChange={readOnly ? undefined : (val) => updatePage3Field("investigations", val)} />
      <FinalDiagnosis data={page3Data.finalDiagnosis} onChange={readOnly ? undefined : (val) => updatePage3Field("finalDiagnosis", val)} />
      <ProblemList data={page3Data.problemList} onChange={readOnly ? undefined : (val) => updatePage3Field("problemList", val)} />
      <TreatmentPlan data={page3Data.treatmentPlan} onChange={readOnly ? undefined : (val) => updatePage3Field("treatmentPlan", val)} />
      <DoctorSignature
        referredOut={page3Data.referredOut}
        referralDetails={page3Data.referralDetails}
        onReferredOutChange={readOnly ? undefined : (checked) => setPage3Data((prev) => ({ ...prev, referredOut: checked, referralDetails: checked ? prev.referralDetails : "" }))}
        onReferralDetailsChange={readOnly ? undefined : (val) => updatePage3Field("referralDetails", val)}
      />
    </div>
  );

  const renderPrescription = () => (
    <div className="rx-prescription-container">
      <Header />
      <h2 className="rx-main-heading" style={{ margin: "10px 0 14px", textAlign: "left" }}>
        Prescription {readOnly && <span style={{ fontSize: 14, color: "#888", fontWeight: 400 }}>(View Only)</span>}
      </h2>

      <div className="rx-patient-section">
        <div className="rx-row">
          <input type="text" placeholder="Patient Name" value={formData.patientInfo.fullName} readOnly />
          <input type="text" placeholder="ID" value={formData.patientInfo.patientId} readOnly />
          <input type="text" placeholder="Age" value={formData.patientInfo.age} readOnly />
          <select value={formData.patientInfo.gender} disabled>
            <option value="">Gender</option>
            <option>Male</option><option>Female</option><option>Others</option>
          </select>
          <input type="text" placeholder="Date" value={formData.consultation.date} readOnly />
        </div>
        <textarea placeholder="Chief Complaint" value={formData.presentComplaints} readOnly />
        <textarea placeholder="Diagnosis" value={page3Data.finalDiagnosis} readOnly />
      </div>

      <table className="rx-prescription-table">
        <thead>
          <tr>
            <th>S.No</th><th>Type</th><th>Medicine Name</th>
            <th>Dosage<p>(M-AN-E-N)</p></th>
            <th className="rx-small">Qty</th><th>Food</th>
            <th className="rx-small">Days</th><th>Total</th>
          </tr>
        </thead>
        <tbody>
          {medicines.map((med, index) => (
            <tr key={index}>
              <td>{index + 1}</td>
              <td>
                <select value={med.type} disabled={readOnly} onChange={(e) => rxHandleChange(index, "type", e.target.value)}>
                  <option value="">Select</option>
                  <option>Tablet</option><option>Syrup</option><option>Ointment</option>
                </select>
              </td>
              <td className="rx-suggestion-box">
                <input type="text" value={med.name} readOnly={readOnly}
                  onChange={(e) => rxHandleName(index, e.target.value)}
                  onBlur={() => setTimeout(() => { setSuggestions([]); setSuggestionIndex(null); }, 200)}
                />
                {suggestionIndex === index && suggestions.length > 0 && (
                  <div className="rx-suggestions">
                    {suggestions.map((s, i) => <div key={i} onMouseDown={() => rxSelectSuggestion(index, s)}>{s}</div>)}
                  </div>
                )}
              </td>
              <td className="rx-dosage">
                {["M", "AN", "E", "N"].map((t) => (
                  <div key={t} className={`rx-dose-box ${med.dosage[t] ? "active" : ""}`}
                    onClick={() => !readOnly && rxToggleDosage(index, t)}
                    style={readOnly ? { cursor: "default" } : {}}
                  >{t}</div>
                ))}
              </td>
              <td><input type="text" value={med.quantityPerIntake} readOnly={readOnly} onChange={(e) => rxHandleChange(index, "quantityPerIntake", e.target.value)} /></td>
              <td>
                <select value={med.food} disabled={readOnly} onChange={(e) => rxHandleChange(index, "food", e.target.value)}>
                  <option value="">Select</option><option>BF</option><option>AF</option>
                </select>
              </td>
              <td><input type="text" value={med.duration} readOnly={readOnly} onChange={(e) => rxHandleChange(index, "duration", e.target.value.replace(/\D/g, ""))} /></td>
              <td>{rxCalcTotal(med.dosage, med.duration, med.quantityPerIntake)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {!readOnly && (
        <div style={{ display: "flex", gap: "10px", marginTop: "15px" }}>
          <button className="rx-add-btn" onClick={() => setMedicines((p) => [...p, { ...emptyMedRow }])}>Add</button>
          <button className="rx-add-btn" onClick={() => setMedicines((p) => (p.length > 1 ? p.slice(0, -1) : p))}>Remove</button>
        </div>
      )}

      <div className="rx-advice-section">
        <textarea rows="6" placeholder="General Advice" value={advice} readOnly={readOnly} onChange={(e) => setAdvice(e.target.value)} />
      </div>
    </div>
  );

  /* COMPLETE MODE — single screen: before/after photos + next visit date */
  if (mode === "complete") {
    return (
      <div className="jr-layout">
        <JuniorSidebar />
        <div className="jr-main">
          <div className="jr-casesheet-wrapper">
            <div className="jr-casesheet-header">
              <button className="jr-back-btn" onClick={() => navigate("/junior-dashboard/my-casesheets")}>← Back</button>
              <h2 className="jr-page-title" style={{ margin: 0 }}>Complete Case — {formData.patientInfo.fullName}</h2>
            </div>

            <div className="jr-notice jr-notice-complete">
              <strong>Instruction from Intermediate Doctor:</strong> {COMPLETE_INSTRUCTION}
            </div>

            <div className="case-sheet-container">
              <BeforeAfterImages casesheetId={caseSheetId} initialImages={images} />
              <NextVisitBooking
                patientDbId={formData.patientInfo.patientDbId}
                doctorId={ownerDoctorId}
                readOnly={false}
                initialDate={completeNextVisit}
                initialSlot={nextVisitSlot}
                onBooked={(date) => { setCompleteNextVisit(date); setNextVisitSlot(null); }}
              />
            </div>

            {submitError && <p className="jr-form-error">{submitError}</p>}

            <div className="jr-step-nav">
              <span />
              <button className="jr-submit-btn" onClick={handleCompleteCase} disabled={submitting}>
                {submitting ? "Submitting..." : "Complete Case"}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* NEW / EDIT / VIEW MODE */
  const isEdit = mode === "edit";
  return (
    <div className="jr-layout">
      <JuniorSidebar />
      <div className="jr-main">
        <div className="jr-casesheet-wrapper">
          <div className="jr-casesheet-header">
            <button className="jr-back-btn" onClick={() => navigate("/junior-dashboard/my-casesheets")}>← Back</button>
            <h2 className="jr-page-title" style={{ margin: 0 }}>
              {readOnly ? "Case Sheet — View" : isEdit ? "Edit & Resubmit Case Sheet" : "New Case Sheet"}
            </h2>
          </div>

          {isEdit && redoReason && (
            <div className="jr-notice jr-notice-sent-back">
              <strong>Reason for sending back:</strong> {redoReason}
            </div>
          )}

          {step === 0 && renderPage1()}
          {step === 1 && renderPage2()}
          {step === 2 && renderPage3()}
          {step === 3 && renderPrescription()}

          {submitError && <p className="jr-form-error">{submitError}</p>}

          <div className="jr-step-nav">
            {step > 0 ? <button className="jr-prev-btn" onClick={handlePrev}>Previous</button> : <span />}
            {step < STEPS.length - 1 ? (
              <button className="jr-next-btn" onClick={handleNext}>{readOnly ? "Next" : "Save & Next"}</button>
            ) : readOnly ? (
              <span />
            ) : (
              <button className="jr-submit-btn" onClick={handleSubmitFinal} disabled={submitting}>
                {submitting ? "Submitting..." : isEdit ? "Resubmit to Intermediate Doctor" : "Submit to Intermediate Doctor"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default JuniorCasesheetFlow;
