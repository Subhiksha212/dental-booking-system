import React, { useState, useEffect } from "react";
import DateStep from "./reschedule/steps/DateStep";
import TimeSlotStep from "./reschedule/steps/TimeSlotStep";
import { API_ORIGIN, authHeaders } from "../../utils/api";

export default function NewAppointmentBooking({ onBack }) {
  const [step, setStep] = useState(1); // 1=dept, 2=doctor, 3=date, 4=timeslot+complaint
  const [departments, setDepartments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [selectedDept, setSelectedDept] = useState(null);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedSlot, setSelectedSlot] = useState("");
  const [complaints, setComplaints] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    fetch(`${API_ORIGIN}/api/patients/departments`)
      .then(r => r.json())
      .then(d => { if (d.success) setDepartments(d.departments); })
      .catch(() => {});
  }, []);

  const handleSelectDept = (dept) => {
    setSelectedDept(dept);
    setSelectedDoctor(null); setDoctors([]);
    fetch(`${API_ORIGIN}/api/patients/doctors/by-department/${dept.id}`)
      .then(r => r.json())
      .then(d => { if (d.success) setDoctors(d.doctors); })
      .catch(() => {});
    setStep(2);
  };

  const handleSelectDoctor = (doc) => { setSelectedDoctor(doc); setStep(3); };
  const handleDateChange = (date) => { setSelectedDate(date); setSelectedSlot(""); setStep(4); };
  const handleSlotChange = (slot) => setSelectedSlot(slot);

  const handleSubmit = async () => {
    if (!selectedDoctor || !selectedDate || !selectedSlot) {
      setError("Please complete all steps"); return;
    }
    if (!complaints.trim()) {
      setError("Chief Complaint is required."); return;
    }
    setLoading(true); setError("");
    try {
      const res = await fetch(`${API_ORIGIN}/api/appointments/book-patient`, {
        method: "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          patient_db_id: localStorage.getItem("patientDbId"),
          doctor_id: selectedDoctor.id,
          appointment_date: selectedDate,
          appointment_time: selectedSlot,
          complaints: complaints ? [complaints] : [],
        }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.message);
      setSuccess(true);
    } catch (err) {
      setError(err.message || "Booking failed");
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div style={{textAlign:'center',padding:'60px 20px'}}>
        <div style={{fontSize:'60px',marginBottom:'16px'}}>&#10003;</div>
        <h2 style={{color:'#4caf93'}}>Appointment Booked!</h2>
        <p style={{color:'#64748b',marginBottom:'24px'}}>Your appointment has been successfully scheduled.</p>
        <button onClick={onBack} style={{background:'#4caf93',color:'#fff',border:'none',padding:'12px 28px',borderRadius:'8px',fontWeight:'600',fontSize:'15px',cursor:'pointer'}}>
          Back to Appointments
        </button>
      </div>
    );
  }

  const cardStyle = {background:'#fff',borderRadius:'12px',padding:'24px',boxShadow:'0 2px 12px rgba(0,0,0,0.08)',marginBottom:'20px'};
  const chipStyle = (selected) => ({
    display:'inline-block', padding:'10px 18px', borderRadius:'8px', margin:'6px',
    cursor:'pointer', border: selected ? '2px solid #4caf93' : '1px solid #d1d5db',
    background: selected ? '#f0fff4' : '#fff', color: selected ? '#4caf93' : '#334155',
    fontWeight: selected ? '700' : '500', fontSize:'14px', transition:'all 0.2s'
  });

  return (
    <div style={{maxWidth:'860px',margin:'0 auto'}}>
      {/* Header */}
      <div style={{display:'flex',alignItems:'center',gap:'12px',marginBottom:'24px'}}>
        <button onClick={onBack} style={{background:'#4caf93',color:'#fff',border:'none',padding:'8px 16px',borderRadius:'6px',fontWeight:'600',cursor:'pointer'}}>
          &larr; Back
        </button>
        <h2 style={{margin:0,color:'#0f172a'}}>Book New Appointment</h2>
      </div>

      {/* Progress */}
      <div style={{display:'flex',gap:'8px',marginBottom:'24px',flexWrap:'wrap'}}>
        {['Department','Doctor','Date','Time Slot'].map((label, i) => (
          <div key={label} style={{display:'flex',alignItems:'center',gap:'6px'}}>
            <div style={{width:'28px',height:'28px',borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center',background: step > i+1 ? '#4caf93' : step === i+1 ? '#4caf93' : '#e2e8f0',color: step >= i+1 ? '#fff' : '#94a3b8',fontWeight:'700',fontSize:'13px'}}>
              {step > i+1 ? '✓' : i+1}
            </div>
            <span style={{fontSize:'13px',color: step >= i+1 ? '#4caf93' : '#94a3b8',fontWeight: step === i+1 ? '700' : '400'}}>{label}</span>
            {i < 3 && <span style={{color:'#d1d5db'}}>&rsaquo;</span>}
          </div>
        ))}
      </div>

      {/* Step 1: Department */}
      <div style={cardStyle}>
        <h3 style={{margin:'0 0 16px',color:'#0f172a'}}>1. Select Department</h3>
        <div>
          {departments.length === 0 ? <p style={{color:'#94a3b8'}}>Loading departments&hellip;</p> : departments.map(d => (
            <span key={d.id} style={chipStyle(selectedDept?.id === d.id)} onClick={() => handleSelectDept(d)}>{d.name}</span>
          ))}
        </div>
      </div>

      {/* Step 2: Doctor */}
      {step >= 2 && selectedDept && (
        <div style={cardStyle}>
          <h3 style={{margin:'0 0 4px',color:'#0f172a'}}>2. Select Doctor</h3>
          <p style={{margin:'0 0 14px',color:'#64748b',fontSize:'13px'}}>Department: <strong>{selectedDept.name}</strong></p>
          {doctors.length === 0 ? (
            <p style={{color:'#94a3b8'}}>No doctors available in this department.</p>
          ) : doctors.map(doc => (
            <span key={doc.id} style={chipStyle(selectedDoctor?.id === doc.id)} onClick={() => handleSelectDoctor(doc)}>
              {doc.name}{doc.specialization ? ` — ${doc.specialization}` : ''}
            </span>
          ))}
        </div>
      )}

      {/* Step 3: Date */}
      {step >= 3 && selectedDoctor && (
        <div style={cardStyle}>
          <h3 style={{margin:'0 0 4px',color:'#0f172a'}}>3. Select Date</h3>
          <p style={{margin:'0 0 14px',color:'#64748b',fontSize:'13px'}}>Doctor: <strong>{selectedDoctor.name}</strong></p>
          <DateStep selectedDate={selectedDate} onDateChange={handleDateChange} />
        </div>
      )}

      {/* Step 4: Time + Complaint */}
      {step >= 4 && selectedDate && (
        <div style={cardStyle}>
          <h3 style={{margin:'0 0 4px',color:'#0f172a'}}>4. Select Time Slot</h3>
          <p style={{margin:'0 0 14px',color:'#64748b',fontSize:'13px'}}>Date: <strong>{selectedDate}</strong></p>
          <TimeSlotStep
            selectedSlot={selectedSlot}
            selectedDate={selectedDate}
            onSlotChange={handleSlotChange}
            doctorId={selectedDoctor?.id}
          />

          {selectedSlot && (
            <div style={{marginTop:'20px'}}>
              <label style={{display:'block',fontWeight:'600',marginBottom:'8px',color:'#374151'}}>
                Chief Complaint <span style={{color:'#e53935'}}>*</span>
              </label>
              <textarea
                value={complaints}
                onChange={e => setComplaints(e.target.value)}
                placeholder="Describe your complaint or reason for visit&hellip;"
                rows={3}
                style={{width:'100%',padding:'12px',borderRadius:'8px',border:'1px solid #d1d5db',fontSize:'14px',boxSizing:'border-box',resize:'vertical'}}
              />
            </div>
          )}
        </div>
      )}

      {/* Submit */}
      {selectedSlot && (
        <div style={{background:'#f0fff4',border:'1px solid #4caf93',borderRadius:'12px',padding:'20px',display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:'12px'}}>
          <div style={{fontSize:'14px',color:'#0f172a'}}>
            <strong>{selectedDoctor?.name}</strong> &nbsp;&middot;&nbsp; {selectedDate} &nbsp;&middot;&nbsp; {selectedSlot}
          </div>
          {error && <p style={{color:'#e53935',margin:0,fontSize:'13px'}}>{error}</p>}
          <button onClick={handleSubmit} disabled={loading}
            style={{background:'#4caf93',color:'#fff',border:'none',padding:'12px 28px',borderRadius:'8px',fontWeight:'700',fontSize:'15px',cursor:'pointer'}}>
            {loading ? 'Booking…' : 'Confirm Appointment'}
          </button>
        </div>
      )}
    </div>
  );
}
