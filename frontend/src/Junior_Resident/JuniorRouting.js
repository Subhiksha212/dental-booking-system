import React from "react";
import { Routes, Route } from "react-router-dom";
import JuniorDashboard from "./pages/JuniorDashboard";
import JuniorNewPatients from "./pages/JuniorNewPatients";
import JuniorAppointmentList from "./pages/JuniorAppointmentList";
import JuniorTreatmentList from "./pages/JuniorTreatmentList";
import JuniorCasesheetFlow from "./pages/JuniorCasesheetFlow";
import JuniorMyCasesheets from "./pages/JuniorMyCasesheets";

function JuniorRouting() {
  return (
    <Routes>
      <Route path="/" element={<JuniorDashboard />} />
      <Route path="/new-patients" element={<JuniorNewPatients />} />
      <Route path="/appointment-list" element={<JuniorAppointmentList />} />
      <Route path="/treatment-list" element={<JuniorTreatmentList />} />
      <Route path="/my-casesheets" element={<JuniorMyCasesheets />} />
      <Route path="/casesheet" element={<JuniorCasesheetFlow />} />
    </Routes>
  );
}

export default JuniorRouting;
