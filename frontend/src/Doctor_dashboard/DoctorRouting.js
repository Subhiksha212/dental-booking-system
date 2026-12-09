import React from "react";
import { Routes, Route } from "react-router-dom";

import TransferredPatients from "./Appointments/pages/TransferredPatients";
import DoctorHome from "./pages/DoctorHome";
import PatientApp from "./Patient_Management/PatientApp";
import CaseSheetManagement from "./casesheet_management/CaseSheetManagement";
import MyAppointments from "./Appointments/pages/MyAppointments";
import MyPerformance from "./pages/MyPerformance";
import DoctorReports from "./Reports/DoctorReports";
import DoctorConsulting from "./pages/DoctorConsulting";
import DoctorTreatmentDuration from "./pages/DoctorTreatmentDuration";

function DoctorRouting() {
  return (
    <Routes>
      <Route path="/" element={<DoctorHome />} />
      <Route path="/patient-management/*" element={<PatientApp />} />
      <Route path="/casesheet-management" element={<CaseSheetManagement />} />
      <Route path="/my-appointments" element={<MyAppointments />} />
      <Route
        path="/transferred-patients"
        element={<TransferredPatients />}
      />
      <Route path="/my-performance" element={<MyPerformance />} />
      <Route path="/reports" element={<DoctorReports />} />
      <Route path="/consulting" element={<DoctorConsulting />} />
      <Route path="/treatment-duration" element={<DoctorTreatmentDuration />} />
    </Routes>
  );
}

export default DoctorRouting;