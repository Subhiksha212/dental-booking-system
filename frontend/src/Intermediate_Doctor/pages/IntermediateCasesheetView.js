import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import IntermediateSidebar from "../components/IntermediateSidebar";
import api from "../../utils/api";
import "../styles/Intermediate.css";
import "../../Doctor_dashboard/Patient_Management/CaseSheet_Prescription/pages/Prescription/Prescription.css";

/* ── original casesheet sub-components (read-only: no onChange passed) ── */
import Header from "../../Doctor_dashboard/Patient_Management/CaseSheet_Prescription/components/Header/Header";
import AllergyAlert from "../../Doctor_dashboard/Patient_Management/CaseSheet_Prescription/components/AllergyAlert/AllergyAlert";
import PatientInfo from "../../Doctor_dashboard/Patient_Management/CaseSheet_Prescription/components/PatientInfo/PatientInfo";
import VitalSigns from "../../Doctor_dashboard/Patient_Management/CaseSheet_Prescription/components/VitalSigns/VitalSigns";
import PainScale from "../../Doctor_dashboard/Patient_Management/CaseSheet_Prescription/components/PainScale/PainScale";
import ConsultationInfo from "../../Doctor_dashboard/Patient_Management/CaseSheet_Prescription/components/ConsultationInfo/ConsultationInfo";
import AllergySection from "../../Doctor_dashboard/Patient_Management/CaseSheet_Prescription/components/AllergySection/AllergySection";
import PresentComplaints from "../../Doctor_dashboard/Patient_Management/CaseSheet_Prescription/components/PresentComplaints/PresentComplaints";
import PersonalHistory from "../../Doctor_dashboard/Patient_Management/CaseSheet_Prescription/components/PersonalHistory/PersonalHistory";
import NutritionalStatus from "../../Doctor_dashboard/Patient_Management/CaseSheet_Prescription/components/NutritionalStatus/NutritionalStatus";
import PastHistory from "../../Doctor_dashboard/Patient_Management/CaseSheet_Prescription/components/PastHistory/PastHistory";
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

/* ── mock data (fallback only, if the real casesheet can't be loaded) ── */
// Empty shape shown only for the brief instant before the real case sheet
// loads (the component returns its "Loading..." state while this is active,
// so it's never actually visible — just a safe initial shape to render from).
const EMPTY_VIEW_MODEL = {
  allergy: { hasAllergy: "", details: "" },
  page1: {
    patientInfo: {
      patientId: "", fullName: "", dob: "", age: "", gender: "", mobile: "",
      email: "", address: "", typeOfCase: "", referredIn: false, referredInDetails: "",
    },
    vitals: { height: "", weight: "", bmi: "", spo2: "", pulse: "", bloodPressure: "", temperature: "", respiratoryRate: "" },
    painScore: "",
    consultation: { date: "", time: "", doctor: "" },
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
  },
  page2: {
    dentalHistory: "", habits: "",
    clinicalExamination: { softTissue: "", hardTissue: "", tmj: "" },
    intraoralFindings: { selectedTeeth: [], toothNotes: {} },
    periodontalStatus: "", occlusion: "",
    otherFindings: { findings: "", xrayFileName: "" },
    provisionalDiagnosis: "",
  },
  page3: { investigations: "", finalDiagnosis: "", problemList: "", treatmentPlan: "" },
  prescription: { patient: { name: "", id: "", age: "", gender: "", date: "" }, complaint: "", diagnosis: "", medicines: [], advice: "", nextVisit: "" },
};

const foodFromDb = (f) => (f === "Before" ? "BF" : f === "After" ? "AF" : f === "With" ? "With" : "");

// Map the backend's flat casesheet row (same shape as /doctor/casesheets/:id)
// into the nested view-model these sub-components expect — reusing the exact
// field mapping already proven in CaseSheet.js / CaseSheetPage2.js / CaseSheetPage3.js.
function mapToViewModel(cs) {
  const page1Raw = cs.page1 || {};
  const page2Raw = cs.page2 || {};
  const page3Raw = cs.page3 || {};

  const address = [cs.door_no, cs.street, cs.city, cs.state, cs.postal_code, cs.country]
    .filter(Boolean).join(", ");

  const pastDiseases = page1Raw.past_diseases
    ? (typeof page1Raw.past_diseases === "string" ? JSON.parse(page1Raw.past_diseases) : page1Raw.past_diseases)
    : {};
  const personalHistory = page1Raw.personal_history
    ? (typeof page1Raw.personal_history === "string" ? JSON.parse(page1Raw.personal_history) : page1Raw.personal_history)
    : [];
  const intraoralFindings = page2Raw.tooth_findings
    ? (typeof page2Raw.tooth_findings === "string" ? JSON.parse(page2Raw.tooth_findings) : page2Raw.tooth_findings)
    : { selectedTeeth: [], toothNotes: {} };

  const allergy = {
    hasAllergy: page1Raw.has_allergy != null ? (page1Raw.has_allergy ? "Yes" : "No") : "",
    details: page1Raw.allergy_details || "",
  };

  const page1 = {
    patientInfo: {
      patientId: cs.formatted_patient_id || String(cs.patient_id),
      fullName: `${cs.first_name || ""} ${cs.last_name || ""}`.trim(),
      dob: cs.dob ? String(cs.dob).slice(0, 10) : "",
      age: "",
      gender: cs.gender || "",
      mobile: cs.phone || "",
      email: cs.email || "",
      address,
      typeOfCase: cs.type_of_case || "",
      referredIn: Boolean(cs.referred_in),
      referredInDetails: page1Raw.referred_in_details || "",
    },
    vitals: {
      height: page1Raw.height || "",
      weight: page1Raw.weight || "",
      bmi: page1Raw.bmi || "",
      spo2: page1Raw.spo2 || "",
      pulse: page1Raw.pulse || "",
      bloodPressure: page1Raw.blood_pressure || "",
      temperature: page1Raw.temperature || "",
      respiratoryRate: page1Raw.respiratory_rate || "",
    },
    painScore: page1Raw.pain_score || "",
    consultation: {
      date: cs.consultation_date ? String(cs.consultation_date).slice(0, 10) : "",
      time: cs.consultation_time || "",
      doctor: cs.doctorName || "",
    },
    presentComplaints: page1Raw.present_complaints || cs.chief_complaint || "",
    personalHistory,
    otherHabit: page1Raw.other_habit || "",
    nutritionalStatus: page1Raw.nutritional_status || "",
    pastHistory: {
      diseases: {
        HTN: false, CAD: false, DM: false, COPD: false, APD: false,
        "Seizure Disorder": false, CKD: false, "Thyroid Disorder": false, Others: false,
        ...pastDiseases,
      },
      hasPreviousHospitalization: page1Raw.has_previous_hospitalization != null
        ? (page1Raw.has_previous_hospitalization ? "Yes" : "No") : "",
      hospitalizations: (cs.hospitalizations || []).map((h) => ({
        hospital_name: h.hospital_name, purpose: h.purpose, treatment_done: h.treatment_done,
      })),
      hasPreviousSurgery: page1Raw.has_previous_surgery != null
        ? (page1Raw.has_previous_surgery ? "Yes" : "No") : "",
      surgeries: (cs.surgeries || []).map((s) => ({
        surgery_name: s.surgery_name, age_during_surgery: s.age_during_surgery,
        year: s.year, complications: s.complications,
      })),
      otherDisease: page1Raw.other_disease || "",
    },
  };

  const page2 = {
    dentalHistory: page2Raw.dental_history || "",
    habits: page2Raw.habits_dental || "",
    clinicalExamination: {
      softTissue: page2Raw.soft_tissue || "",
      hardTissue: page2Raw.hard_tissue || "",
      tmj: page2Raw.tmj || "",
    },
    intraoralFindings,
    periodontalStatus: page2Raw.periodontal_status || "",
    occlusion: page2Raw.occlusion || "",
    otherFindings: {
      findings: page2Raw.other_clinical_findings || "",
      xrayFileName: page2Raw.xray_file_name || "",
    },
    provisionalDiagnosis: page2Raw.provisional_diagnosis || "",
  };

  const page3 = {
    investigations: page3Raw.investigations || "",
    finalDiagnosis: page3Raw.final_diagnosis || "",
    problemList: page3Raw.problem_list || "",
    treatmentPlan: page3Raw.treatment_plan || "",
  };

  let prescription = {
    patient: {
      name: page1.patientInfo.fullName,
      id: page1.patientInfo.patientId,
      age: page1.patientInfo.age,
      gender: page1.patientInfo.gender,
      date: page1.consultation.date,
    },
    complaint: page1.presentComplaints,
    diagnosis: page3.finalDiagnosis,
    medicines: [],
    advice: "",
    nextVisit: "",
  };
  if (cs.prescription) {
    const pr = cs.prescription;
    prescription = {
      patient: {
        name: page1.patientInfo.fullName,
        id: page1.patientInfo.patientId,
        age: page1.patientInfo.age,
        gender: page1.patientInfo.gender,
        date: page1.consultation.date,
      },
      complaint: pr.complaint || page1.presentComplaints,
      diagnosis: pr.diagnosis || page3.finalDiagnosis,
      medicines: (pr.medicines || []).map((m) => ({
        type: m.type || "",
        name: m.name || "",
        dosage: { M: !!m.dosage_m, AN: !!m.dosage_an, E: !!m.dosage_e, N: !!m.dosage_n },
        quantityPerIntake: m.quantity_per_intake || "",
        food: foodFromDb(m.food),
        duration: m.duration_days != null ? String(m.duration_days) : "",
      })),
      advice: pr.advice || "",
      nextVisit: pr.next_visit_date ? String(pr.next_visit_date).slice(0, 10) : "",
    };
  }

  return { allergy, page1, page2, page3, prescription };
}

const calcTotal = (dosage, days, qty) => {
  const times = Object.values(dosage).filter(Boolean).length;
  return Math.ceil(times * (parseInt(days) || 0) * (parseFloat(qty) || 0));
};

const PAGES = ["Page 1 — Patient Info", "Page 2 — Clinical", "Page 3 — Diagnosis", "Prescription"];

/* ── modals ── */
const SendBackModal = ({ onConfirm, onClose }) => {
  const [reason, setReason] = useState("");
  return (
    <div className="im-modal-backdrop" onClick={onClose}>
      <div className="im-modal" onClick={(e) => e.stopPropagation()}>
        <div className="im-modal-header">
          <h3>Send Back (Redo)</h3>
          <button className="im-modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="im-modal-body">
          <label>Reason / Instructions for Junior</label>
          <textarea rows={4} value={reason} onChange={(e) => setReason(e.target.value)}
            placeholder="Describe what needs to be corrected..." autoFocus />
        </div>
        <div className="im-modal-footer">
          <button className="im-modal-cancel" onClick={onClose}>Cancel</button>
          <button className="im-modal-confirm im-confirm-red"
            onClick={() => reason.trim() && onConfirm(reason)} disabled={!reason.trim()}>
            Send Back
          </button>
        </div>
      </div>
    </div>
  );
};

const ForwardModal = ({ doctors, onConfirm, onClose }) => {
  const [selectedDoctor, setSelectedDoctor] = useState("");
  const [note, setNote] = useState("");
  return (
    <div className="im-modal-backdrop" onClick={onClose}>
      <div className="im-modal" onClick={(e) => e.stopPropagation()}>
        <div className="im-modal-header">
          <h3>Forward to Senior Doctor</h3>
          <button className="im-modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="im-modal-body">
          <label>Select Doctor</label>
          <select value={selectedDoctor} onChange={(e) => setSelectedDoctor(e.target.value)} className="im-modal-select">
            <option value="">— Choose a doctor —</option>
            {doctors.map((d) => <option key={d.id} value={d.id}>{d.name} — {d.specialization || d.role}</option>)}
          </select>
          <label>Note (optional)</label>
          <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Any notes for the doctor..." />
        </div>
        <div className="im-modal-footer">
          <button className="im-modal-cancel" onClick={onClose}>Cancel</button>
          <button className="im-modal-confirm" onClick={() => selectedDoctor && onConfirm(selectedDoctor, note)} disabled={!selectedDoctor}>
            Forward
          </button>
        </div>
      </div>
    </div>
  );
};

const ConsultingModal = ({ doctors, onConfirm, onClose }) => {
  const [selectedDoctor, setSelectedDoctor] = useState("");
  const [message, setMessage] = useState("");
  return (
    <div className="im-modal-backdrop" onClick={onClose}>
      <div className="im-modal" onClick={(e) => e.stopPropagation()}>
        <div className="im-modal-header">
          <h3>Send Consulting Request</h3>
          <button className="im-modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="im-modal-body">
          <label>Select Senior Doctor</label>
          <select value={selectedDoctor} onChange={(e) => setSelectedDoctor(e.target.value)} className="im-modal-select">
            <option value="">— Choose a doctor —</option>
            {doctors.map((d) => <option key={d.id} value={d.id}>{d.name} — {d.specialization || d.role}</option>)}
          </select>
          <label>Consulting Question / Message</label>
          <textarea rows={4} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Describe your query..." autoFocus />
        </div>
        <div className="im-modal-footer">
          <button className="im-modal-cancel" onClick={onClose}>Cancel</button>
          <button className="im-modal-confirm im-confirm-purple"
            onClick={() => selectedDoctor && message.trim() && onConfirm(selectedDoctor, message)}
            disabled={!selectedDoctor || !message.trim()}>
            Send Request
          </button>
        </div>
      </div>
    </div>
  );
};

/* ════════════════════════════════════════════════════════ */
const IntermediateCasesheetView = () => {
  const { casesheetId } = useParams();
  const navigate = useNavigate();

  const [viewModel, setViewModel] = useState(EMPTY_VIEW_MODEL);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);

  const [page, setPage] = useState(0);
  const [modal, setModal] = useState(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [actionDone, setActionDone] = useState(false);
  const [actionMsg, setActionMsg] = useState("");
  const [actionBusy, setActionBusy] = useState(false);

  useEffect(() => {
    if (!casesheetId) { setLoading(false); return; }
    api(`/intermediate/casesheets/${casesheetId}`)
      .then((res) => {
        if (res?.success) setViewModel(mapToViewModel(res.data));
      })
      .catch((err) => console.error("Error loading casesheet:", err))
      .finally(() => setLoading(false));

    api("/intermediate/doctors")
      .then((res) => { if (res?.success) setDoctors(res.data || []); })
      .catch((err) => console.error("Error loading doctors list:", err));
  }, [casesheetId]);

  const doAction = (msg) => { setActionDone(true); setActionMsg(msg); setModal(null); };
  const { page1, page2, page3, allergy, prescription } = viewModel;

  const handleApprove = async () => {
    setActionBusy(true);
    try {
      const res = await api(`/intermediate/casesheets/${casesheetId}/approve`, { method: "PATCH" });
      if (res?.success) doAction("Intake approved — sent back to the Junior to complete diagnosis, treatment plan and prescription.");
      else doAction(res?.message || "Unable to approve. Please try again.");
    } catch (err) {
      doAction("Network error. Please try again.");
    } finally {
      setActionBusy(false);
    }
  };

  const handleSendBack = async (reason) => {
    setActionBusy(true);
    try {
      const res = await api(`/intermediate/casesheets/${casesheetId}/sendback`, {
        method: "PATCH",
        body: JSON.stringify({ reason }),
      });
      if (res?.success) doAction(`Case sheet sent back to Junior with reason: "${reason}"`);
      else doAction(res?.message || "Unable to send back. Please try again.");
    } catch (err) {
      doAction("Network error. Please try again.");
    } finally {
      setActionBusy(false);
    }
  };

  const handleForward = async (doctorId, note) => {
    setActionBusy(true);
    try {
      const res = await api(`/intermediate/casesheets/${casesheetId}/forward`, {
        method: "POST",
        body: JSON.stringify({ to_doctor_id: doctorId, reason: note }),
      });
      const doc = doctors.find((d) => String(d.id) === String(doctorId));
      if (res?.success) doAction(`Case sheet forwarded to ${doc?.name || "Senior Doctor"}.`);
      else doAction(res?.message || "Unable to forward. Please try again.");
    } catch (err) {
      doAction("Network error. Please try again.");
    } finally {
      setActionBusy(false);
    }
  };

  const handleConsult = async (doctorId, message) => {
    setActionBusy(true);
    const doc = doctors.find((d) => String(d.id) === String(doctorId));
    try {
      const res = await api("/consulting/send", {
        method: "POST",
        body: JSON.stringify({
          target_role: doc?.role === "hod" ? "hod" : "doctor",
          patient_name: page1.patientInfo.fullName,
          patient_id: page1.patientInfo.patientId,
          casesheet_label: `CS-${casesheetId}`,
          case_sheet_id: casesheetId,
          question: message,
        }),
      });
      if (res?.success) doAction(`Consulting request sent to ${doc?.name || "Senior Doctor"}.`);
      else doAction(res?.message || "Unable to send request. Please try again.");
    } catch (err) {
      doAction("Network error. Please try again.");
    } finally {
      setActionBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="im-layout">
        <IntermediateSidebar />
        <div className="im-main"><p className="im-consult-msg">Loading case sheet...</p></div>
      </div>
    );
  }

  if (actionDone) {
    return (
      <div className="im-layout">
        <IntermediateSidebar />
        <div className="im-main">
          <div className="im-action-done">
            <div className="im-action-done-icon">✓</div>
            <h2 className="im-action-done-title">Done</h2>
            <p className="im-action-done-msg">{actionMsg}</p>
            <button className="im-view-btn" onClick={() => navigate("/intermediate-dashboard/pending")}>
              Back to Pending List
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="im-layout">
      <IntermediateSidebar />
      <div className="im-main">

        <button className="im-back-btn" onClick={() => navigate("/intermediate-dashboard/pending")}>
          ← Back
        </button>

        {/* ── top bar ── */}
        <div className="im-casesheet-topbar">
          <h2 className="im-casesheet-topbar-title">
            Case Sheet Review — {page1.patientInfo.fullName}
          </h2>
        </div>

        {/* ── page content ── */}
        <div className="im-casesheet-content">
          {page === 0 && (
            <div className="case-sheet-container">
              <Header title="Out Patient Department" />
              <AllergyAlert allergy={allergy} />
              <PatientInfo data={page1.patientInfo} />
              <VitalSigns data={page1.vitals} />
              <PainScale data={page1.painScore} />
              <ConsultationInfo data={page1.consultation} />
              <AllergySection data={allergy} />
              <PresentComplaints data={page1.presentComplaints} />
              <PastHistory
                diseases={page1.pastHistory.diseases}
                otherDisease={page1.pastHistory.otherDisease}
                hasPreviousHospitalization={page1.pastHistory.hasPreviousHospitalization}
                hasPreviousSurgery={page1.pastHistory.hasPreviousSurgery}
                hospitalizations={page1.pastHistory.hospitalizations}
                surgeries={page1.pastHistory.surgeries}
              />
              <PersonalHistory data={page1.personalHistory} otherHabit={page1.otherHabit} />
              <NutritionalStatus data={page1.nutritionalStatus} />
            </div>
          )}

          {page === 1 && (
            <div className="case-sheet-container">
              <Header title="Out Patient Department" />
              <AllergyAlert allergy={allergy} />
              <DentalHistory data={page2.dentalHistory} />
              <HabitsSection data={page2.habits} />
              <ClinicalExamination data={page2.clinicalExamination} />
              <IntraoralFindings data={page2.intraoralFindings} />
              <PeriodontalStatus data={page2.periodontalStatus} />
              <OcclusionSection data={page2.occlusion} />
              <OtherFindings data={page2.otherFindings} />
              <ProvisionalDiagnosis data={page2.provisionalDiagnosis} />
            </div>
          )}

          {page === 2 && (
            <div className="case-sheet-container">
              <Header title="Out Patient Department" />
              <AllergyAlert allergy={allergy} />
              <InvestigationsSection data={page3.investigations} />
              <FinalDiagnosis data={page3.finalDiagnosis} />
              <ProblemList data={page3.problemList} />
              <TreatmentPlan data={page3.treatmentPlan} />
            </div>
          )}

          {page === 3 && (
            <div className="rx-prescription-container">
              <Header />
              <h2 className="rx-main-heading">Prescription <span className="rx-view-label">(View Only)</span></h2>

              <div className="rx-patient-section">
                <div className="rx-row">
                  <input type="text" value={prescription.patient.name}   readOnly placeholder="Patient Name" />
                  <input type="text" value={prescription.patient.id}     readOnly placeholder="ID" />
                  <input type="text" value={prescription.patient.age}    readOnly placeholder="Age" />
                  <select value={prescription.patient.gender} disabled>
                    <option>Male</option><option>Female</option><option>Others</option>
                  </select>
                  <input type="text" value={prescription.patient.date}   readOnly placeholder="Date" />
                </div>
                <textarea value={prescription.complaint} readOnly placeholder="Chief Complaint" />
                <textarea value={prescription.diagnosis} readOnly placeholder="Diagnosis" />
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
                  {prescription.medicines.length === 0 ? (
                    <tr><td colSpan="8" className="no-data">No medicines recorded yet.</td></tr>
                  ) : prescription.medicines.map((med, i) => (
                    <tr key={i}>
                      <td>{i + 1}</td>
                      <td><select value={med.type} disabled><option>{med.type}</option></select></td>
                      <td><input type="text" value={med.name} readOnly /></td>
                      <td className="rx-dosage">
                        {["M", "AN", "E", "N"].map((t) => (
                          <div key={t} className={`rx-dose-box${med.dosage[t] ? " active" : ""}`}
                            style={{ cursor: "default" }}>{t}</div>
                        ))}
                      </td>
                      <td><input type="text" value={med.quantityPerIntake} readOnly /></td>
                      <td><select value={med.food} disabled><option>{med.food}</option></select></td>
                      <td><input type="text" value={med.duration} readOnly /></td>
                      <td>{calcTotal(med.dosage, med.duration, med.quantityPerIntake)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="rx-advice-section">
                <textarea rows="5" value={prescription.advice} readOnly placeholder="General Advice" />
              </div>

              <div className="rx-visit-section">
                <label>Next Visit Date</label>
                <input type="date" value={prescription.nextVisit} readOnly />
              </div>
            </div>
          )}
        </div>

        {/* ── prev / next navigation ── */}
        <div className="im-step-nav">
          {page > 0
            ? <button className="im-nav-btn im-nav-prev" onClick={() => setPage((p) => p - 1)}>← Previous</button>
            : <span />}
          {page < PAGES.length - 1
            ? <button className="im-nav-btn im-nav-next" onClick={() => setPage((p) => p + 1)}>Next →</button>
            : <span />}
        </div>

        {/* ── action panel ── */}
        <div className="im-action-panel">
          <h3>Action</h3>
          <div className="im-action-dropdown-wrap">
            <button className="im-action-dropdown-trigger" onClick={() => setDropdownOpen((o) => !o)} disabled={actionBusy}>
              {actionBusy ? "Working..." : "Choose Action ▾"}
            </button>
            {dropdownOpen && (
              <div className="im-action-dropdown-menu" onClick={() => setDropdownOpen(false)}>
                <button className="im-action-btn im-btn-approve" onClick={handleApprove}>
                  ✓ Approve
                </button>
                <button className="im-action-btn im-btn-sendback" onClick={() => setModal("sendback")}>
                  ↩ Send Back (Redo)
                </button>
                <button className="im-action-btn im-btn-forward" onClick={() => setModal("forward")}>
                  → Forward to Senior Doctor
                </button>
                <button className="im-action-btn im-btn-consult" onClick={() => setModal("consult")}>
                  ? Send for Consulting
                </button>
              </div>
            )}
          </div>
        </div>

      </div>

      {modal === "sendback" && (
        <SendBackModal onClose={() => setModal(null)} onConfirm={handleSendBack} />
      )}
      {modal === "forward" && (
        <ForwardModal doctors={doctors} onClose={() => setModal(null)} onConfirm={handleForward} />
      )}
      {modal === "consult" && (
        <ConsultingModal doctors={doctors} onClose={() => setModal(null)} onConfirm={handleConsult} />
      )}
    </div>
  );
};

export default IntermediateCasesheetView;
