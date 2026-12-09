import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import DoctorSidebar from '../components/DoctorSidebar';
import PatientTable from './PatientTable';
import ForwardedPatients from './ForwardedPatients';
import CaseSheet from './CaseSheet_Prescription/pages/CaseSheet';
import CaseSheetPage2 from './CaseSheet_Prescription/pages/CaseSheetPage2';
import CaseSheetPage3 from './CaseSheet_Prescription/pages/CaseSheetPage3';
import PastHistoryPage from './CaseSheet_Prescription/pages/PastHistoryPage';
import Prescription from './CaseSheet_Prescription/pages/Prescription/Prescription';
import './PatientApp.css';
import './CaseSheet_Prescription/styles/global.css';

function PatientApp() {
  return (
    <div className="layout">
      <DoctorSidebar />

      <main className="dashboard patient-management-page">
        <Routes>
          <Route index element={<PatientTable />} />
          <Route path="forwarded-patients" element={<ForwardedPatients />} />
          <Route path="casesheet" element={<CaseSheet />} />
          <Route path="casesheet/page2" element={<CaseSheetPage2 />} />
          <Route path="casesheet/page3" element={<CaseSheetPage3 />} />
          <Route path="prescription/:id" element={<Prescription />} />
          <Route path="past-history" element={<PastHistoryPage />} />
          <Route path="*" element={<Navigate to="/doctor-dashboard/patient-management" replace />} />
        </Routes>
      </main>
    </div>
  );
}

export default PatientApp;