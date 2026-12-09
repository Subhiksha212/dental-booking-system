import React, { useState, useEffect } from 'react';
import Login from "./components/Login";
import Dashboard from "./components/Dashboard";
import Navbar from "./components/Navbar";
import ResetPassword from "./components/ResetPassword";
import BookAppointment from "./components/reschedule/BookAppointment";
import NewAppointmentBooking from "./components/NewAppointmentBooking";
import "./App.css";

function App() {
  const [view, setView] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [patientName, setPatientName] = useState("");
  const [patientId, setPatientId] = useState("");
  const [resetEmail, setResetEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [selectedAppointment, setSelectedAppointment] = useState(null);

  useEffect(() => {
    if (localStorage.getItem("userRole") === "patient" && localStorage.getItem("patientId")) {
      setPatientName(localStorage.getItem("patientName") || "");
      setPatientId(localStorage.getItem("patientId") || "");
      setView("dashboard");
    }
  }, []);

  const handleLogout = () => {
    ["userRole","patientId","patientDbId","patientName","patientEmail","patientPhone"].forEach(k => localStorage.removeItem(k));
    setView("login");
    setEmail(""); setPassword(""); setPatientName(""); setPatientId("");
    setSelectedAppointment(null);
  };

  const handleLoginSuccess = () => {
    setPatientName(localStorage.getItem("patientName") || "");
    setPatientId(localStorage.getItem("patientId") || "");
    setView("dashboard");
  };

  const handleOpenReschedule = (appointment) => {
    setSelectedAppointment(appointment);
    setView("reschedule");
  };

  const handleNewBooking = () => setView("newbooking");

  const handleBackToDashboard = () => setView("dashboard");

  return (
    <div className="eu-app">
      <Navbar
        patientName={view !== "login" && view !== "reset" ? patientName : ""}
        patientId={view !== "login" && view !== "reset" ? patientId : ""}
        onLogout={view !== "login" && view !== "reset" ? handleLogout : null}
        onBack={view === "reschedule" ? handleBackToDashboard : null}
      />

      {view === "login" && (
        <Login
          email={email} setEmail={setEmail}
          password={password} setPassword={setPassword}
          setView={(v) => { if (v === "dashboard") handleLoginSuccess(); else setView(v); }}
        />
      )}

      {view === "reset" && (
        <ResetPassword
          resetEmail={resetEmail} setResetEmail={setResetEmail}
          newPassword={newPassword} setNewPassword={setNewPassword}
          confirmNewPassword={confirmNewPassword} setConfirmNewPassword={setConfirmNewPassword}
          setView={setView}
        />
      )}

      {view === "dashboard" && (
        <Dashboard
          patientName={patientName} patientId={patientId}
          onLogout={handleLogout} onReschedule={handleOpenReschedule}
          onNewBooking={handleNewBooking}
        />
      )}

      {view === "reschedule" && (
        <div style={{ padding: "20px", marginTop: "70px" }}>
          {selectedAppointment && (
            <div style={{ background:"#f8fafc", border:"1px solid #d1d5db", borderRadius:"8px", padding:"15px", marginBottom:"20px" }}>
              <h3>Reschedule Appointment</h3>
              <p><strong>Date:</strong> {selectedAppointment.date}</p>
              <p><strong>Time:</strong> {selectedAppointment.time} {selectedAppointment.meridian}</p>
              <p><strong>Complaint:</strong> {selectedAppointment.complaint}</p>
            </div>
          )}
          <BookAppointment
            user={{ id: patientId, name: patientName }}
            selectedAppointment={selectedAppointment}
            doctorId={selectedAppointment?.doctor_id || null}
            doctorName={selectedAppointment?.doctorName || selectedAppointment?.doctor_name || null}
            appointmentId={selectedAppointment?.appointmentId || null}
            onBack={handleBackToDashboard}
          />
        </div>
      )}

      {view === "newbooking" && (
        <div style={{ marginTop: "70px", padding: "20px" }}>
          <NewAppointmentBooking onBack={() => setView("dashboard")} />
        </div>
      )}
    </div>
  );
}

export default App;
