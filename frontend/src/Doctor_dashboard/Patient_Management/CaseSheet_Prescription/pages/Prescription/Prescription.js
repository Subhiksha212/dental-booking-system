import React, { useState, useEffect } from "react";
import { useLocation, useParams } from "react-router-dom";
import "./Prescription.css";
import "./pdf.css";
import Header from "../../components/Header/Header";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import api from '../../../../../utils/api';

const emptyRow = {
  type: "",
  name: "",
  dosage: { M: false, AN: false, E: false, N: false },
  quantityPerIntake: "",
  food: "",
  duration: "",
  notes: "",
};

const medicineOptions = [
  "Paracetamol", "Amoxicillin", "Ibuprofen", "Cetirizine",
  "Metformin", "Aspirin", "Azithromycin", "Omeprazole",
];

const Prescription = () => {
  const location = useLocation();
  const { id: casesheetId } = useParams();

  const params = new URLSearchParams(location.search);
  const viewOnly = params.get('mode') === 'view';

  const [patientDetails, setPatientDetails] = useState({
    name: "", id: "", age: "", gender: "", date: null, complaint: "", diagnosis: "",
  });
  const [advice, setAdvice]       = useState("");
  const [medicines, setMedicines] = useState([{ ...emptyRow }]);
  const [nextVisit, setNextVisit] = useState("");

  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(null);
  const [filteredSuggestions, setFilteredSuggestions]     = useState([]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const calculateAgeFromDob = (dobValue) => {
    if (!dobValue) return "";
    const dob = new Date(dobValue);
    if (Number.isNaN(dob.getTime())) return "";
    const today = new Date();
    let age = today.getFullYear() - dob.getFullYear();
    const m = today.getMonth() - dob.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) age--;
    return age >= 0 ? String(age) : "";
  };

  const toSafeDate = (value) => {
    if (!value) return null;
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  };

  useEffect(() => {
    if (!casesheetId) return;

    const hydrate = async () => {
      let page3NextVisit = "";

      // Load patient + casesheet info from real backend
      try {
        const json = await api(`/doctor/casesheets/${casesheetId}`);
        if (json.success && json.data) {
          const cs = json.data;
          setPatientDetails({
            name:      `${cs.first_name || ""} ${cs.last_name || ""}`.trim(),
            id:        String(cs.patient_id || ""),
            age:       calculateAgeFromDob(cs.dob),
            gender:    cs.gender || "",
            date:      toSafeDate(cs.consultation_date),
            complaint: cs.chief_complaint || "",
            diagnosis: cs.page3?.final_diagnosis || "",
          });
          // Capture next_visit_date from page3 as fallback
          if (cs.page3?.next_visit_date) {
            page3NextVisit = cs.page3.next_visit_date.slice(0, 10);
          }
        }
      } catch (e) {
        console.error("Failed to load casesheet:", e);
      }

      // Load saved prescription medicines/advice from real backend
      try {
        const json = await api(`/prescriptions/${casesheetId}`);
        if (json.success && json.data) {
          const pr = json.data;
          if (Array.isArray(pr.medicines) && pr.medicines.length > 0) {
            setMedicines(pr.medicines);
          }
          if (pr.advice) setAdvice(pr.advice);
          // Use prescription's saved date first, fall back to page3 date
          setNextVisit(pr.next_visit_date || page3NextVisit);
        } else {
          // No prescription yet — pre-fill from page3 if available
          if (page3NextVisit) setNextVisit(page3NextVisit);
        }
      } catch (e) {
        // no prescription saved yet — pre-fill from page3 if available
        if (page3NextVisit) setNextVisit(page3NextVisit);
      }
    };

    hydrate();
  }, [casesheetId]);

  const handleChange = (index, field, value) => {
    const updated = [...medicines];
    updated[index][field] = value;
    setMedicines(updated);
  };

  const handleDosageToggle = (index, time) => {
    const updated = [...medicines];
    updated[index].dosage[time] = !updated[index].dosage[time];
    setMedicines(updated);
  };

  const handleNameChange = (index, value) => {
    handleChange(index, "name", value);
    setFilteredSuggestions(medicineOptions.filter((m) =>
      m.toLowerCase().includes(value.toLowerCase())
    ));
    setActiveSuggestionIndex(index);
  };

  const selectSuggestion = (index, value) => {
    const updated = [...medicines];
    updated[index].name = value;
    setMedicines(updated);
    setFilteredSuggestions([]);
    setActiveSuggestionIndex(null);
  };

  const addRow    = () => setMedicines([...medicines, { ...emptyRow }]);
  const removeRow = () => { if (medicines.length > 1) setMedicines(medicines.slice(0, -1)); };

  const calculateTotal = (dosage, days, qtyPerIntake) => {
    const times = Object.values(dosage).filter(Boolean).length;
    return Math.ceil(times * (parseInt(days) || 0) * (parseFloat(qtyPerIntake) || 0));
  };

  const formatDate = (date) => {
    if (!date) return "";
    const d = new Date(date);
    if (Number.isNaN(d.getTime())) return "";
    return `${String(d.getDate()).padStart(2, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${d.getFullYear()}`;
  };

  const handleSavePrescription = async (e) => {
    e.preventDefault();
    if (!casesheetId) { alert("Casesheet ID missing"); return; }
    try {
      const json = await api(`/prescriptions/${casesheetId}`, {
        method: "PUT",
        body: JSON.stringify({
          advice,
          next_visit_date: nextVisit || null,
          medicines,
        }),
      });
      if (json.success) {
        alert("Prescription saved successfully ✅");
      } else {
        alert("Failed to save: " + json.message);
      }
    } catch (err) {
      console.error(err);
      alert("Server error");
    }
  };

  const handlePrint = async () => {
    const element = document.getElementById("pdf-content");
    const canvas  = await html2canvas(element, { scale: 2 });
    const imgData = canvas.toDataURL("image/png");
    const pdf     = new jsPDF("p", "mm", "a4");
    const imgWidth  = 210;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;
    pdf.addImage(imgData, "PNG", 0, 0, imgWidth, imgHeight);
    pdf.save("Prescription.pdf");
  };

  return (
    <div className="rx-prescription-container">
      <Header />
      <h2 className="rx-main-heading" style={{ margin: "10px 0 14px", textAlign: "left" }}>
        Prescription {viewOnly && <span style={{ fontSize: 14, color: "#888", fontWeight: 400 }}>(View Only)</span>}
      </h2>

      <div className="rx-patient-section">
        <div className="rx-row">
          <input type="text"   placeholder="Patient Name" value={patientDetails.name}          readOnly />
          <input type="text"   placeholder="ID"           value={patientDetails.id}            readOnly />
          <input type="text"   placeholder="Age"          value={patientDetails.age}           readOnly />
          <select value={patientDetails.gender} disabled>
            <option value="">Gender</option>
            <option>Male</option><option>Female</option><option>Others</option>
          </select>
          <input type="text"   placeholder="Date"         value={formatDate(patientDetails.date)} readOnly />
        </div>
        <textarea placeholder="Chief Complaint" value={patientDetails.complaint} readOnly />
        <textarea placeholder="Diagnosis"       value={patientDetails.diagnosis} readOnly />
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
                <select value={med.type} disabled={viewOnly}
                  onChange={(e) => handleChange(index, "type", e.target.value)}>
                  <option value="">Select</option>
                  <option>Tablet</option><option>Syrup</option><option>Ointment</option>
                </select>
              </td>
              <td className="rx-suggestion-box">
                <input type="text" value={med.name} readOnly={viewOnly}
                  onChange={(e) => handleNameChange(index, e.target.value)}
                  onBlur={() => setTimeout(() => { setFilteredSuggestions([]); setActiveSuggestionIndex(null); }, 200)}
                />
                {activeSuggestionIndex === index && filteredSuggestions.length > 0 && (
                  <div className="rx-suggestions">
                    {filteredSuggestions.map((sug, i) => (
                      <div key={i} onMouseDown={() => selectSuggestion(index, sug)}>{sug}</div>
                    ))}
                  </div>
                )}
              </td>
              <td className="rx-dosage">
                {["M", "AN", "E", "N"].map((time) => (
                  <div key={time}
                    className={`rx-dose-box ${med.dosage[time] ? "active" : ""}`}
                    onClick={() => !viewOnly && handleDosageToggle(index, time)}
                    style={viewOnly ? { cursor: "default" } : {}}
                  >{time}</div>
                ))}
              </td>
              <td>
                <input type="text" value={med.quantityPerIntake} readOnly={viewOnly}
                  onChange={(e) => handleChange(index, "quantityPerIntake", e.target.value)} />
              </td>
              <td>
                <select value={med.food} disabled={viewOnly}
                  onChange={(e) => handleChange(index, "food", e.target.value)}>
                  <option value="">Select</option><option>BF</option><option>AF</option>
                </select>
              </td>
              <td>
                <input type="text" value={med.duration} readOnly={viewOnly}
                  onChange={(e) => handleChange(index, "duration", e.target.value.replace(/\D/g, ''))} />
              </td>
              <td>{calculateTotal(med.dosage, med.duration, med.quantityPerIntake)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {!viewOnly && (
        <div style={{ display: "flex", gap: "10px", marginTop: "15px" }}>
          <button className="rx-add-btn" onClick={addRow}>Add</button>
          <button className="rx-add-btn" onClick={removeRow}>Remove</button>
        </div>
      )}

      <div className="rx-advice-section">
        <textarea rows="6" placeholder="General Advice" value={advice} readOnly={viewOnly}
          onChange={(e) => setAdvice(e.target.value)} />
      </div>

      <div className="rx-visit-section">
        <label style={{ display: "block", marginBottom: "6px", fontWeight: 600 }}>Next Visit Date</label>
        <input type="date" value={nextVisit} readOnly={viewOnly}
          onChange={(e) => setNextVisit(e.target.value)} />
      </div>

      <div className="rx-buttons">
        {!viewOnly && (
          <button className="rx-save-btn" onClick={handleSavePrescription}>Save</button>
        )}
        <button className="rx-save-btn" onClick={handlePrint}>Download PDF</button>
      </div>

      <div id="pdf-content" style={{ position: "absolute", left: "-9999px" }}>
        <div className="pdf-container">
          <Header title="Prescription" />
          <div className="pdf-patient-box">
            <div>
              <p><b>Name:</b> {patientDetails.name}</p>
              <p><b>Patient ID:</b> {patientDetails.id}</p>
            </div>
            <div>
              <p><b>Age:</b> {patientDetails.age}</p>
              <p><b>Date:</b> {formatDate(patientDetails.date)}</p>
            </div>
          </div>
          <table className="pdf-table">
            <thead>
              <tr>
                <th>S.No</th><th>Type</th><th>Medicine Name</th>
                <th>Dosage (M-AN-E-N)</th><th>Food</th><th>Days</th><th>Total Qty</th>
              </tr>
            </thead>
            <tbody>
              {medicines.map((med, i) => (
                <tr key={i}>
                  <td>{i + 1}</td><td>{med.type}</td><td>{med.name}</td>
                  <td>{["M", "AN", "E", "N"].map((t) => (med.dosage[t] ? "1" : "0")).join("-")}</td>
                  <td>{med.food}</td><td>{med.duration}</td>
                  <td>{calculateTotal(med.dosage, med.duration, med.quantityPerIntake)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="pdf-note">M - Morning | AN - Afternoon | E - Evening | N - Night</p>
          <div className="pdf-advice">
            <ul>{advice.split("\n").map((line, i) => <li key={i}>{line}</li>)}</ul>
          </div>
          <div className="pdf-footer">
            <p><b>Next Visit:</b> {nextVisit}</p>
            <div className="pdf-sign">
              <p>________________________</p>
              <p>Doctor Signature</p>
            </div>
          </div>
          <p className="pdf-disclaimer">
            This prescription was generated digitally. Kindly consult a doctor for further advice if symptoms persist.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Prescription;
