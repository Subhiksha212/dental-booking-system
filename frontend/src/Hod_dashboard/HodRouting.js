import React from 'react'
import { Routes, Route } from 'react-router-dom'
import HodHome from './pages/HodHome'
import AssignDoctor from './pages/AssignDoctor'
import CasesheetManagement from './casesheet_management/Casesheet_Management.js'
import PatientApp from './Patient_Management/PatientApp'
import DoctorAppointments from './Appointments/pages/DoctorAppointments'
import AppointmentTransfer from './Appointments/pages/AppointmentTransfer'
import MyAppointments from './Appointments/pages/MyAppointments'
import DoctorAnalysis from "./pages/DoctorAnalysis"
import Reports from './Reports/Reports'
import HodTreatmentDuration from './pages/HodTreatmentDuration'
import HodConsulting from './pages/HodConsulting'

function HodRouting() {
  return (
    <Routes>
      <Route path="/" element={<HodHome />} />
      <Route path="/assign-doctor" element={<AssignDoctor />} />
      <Route path="/casesheet-management" element={<CasesheetManagement />} />
      <Route path="/patient-management/*" element={<PatientApp />} />
      <Route path='/appointments/doctor' element={<DoctorAppointments />} />
      <Route path='/appointments/transfer' element={<AppointmentTransfer />} />
      <Route path='/appointments/my' element={<MyAppointments />} />
      <Route path="/doctor-analysis" element={<DoctorAnalysis />} />
      <Route path="/reports" element={<Reports />} />
      <Route path="/treatment-duration" element={<HodTreatmentDuration />} />
      <Route path="/consulting" element={<HodConsulting />} />
    </Routes>
  )
}

export default HodRouting