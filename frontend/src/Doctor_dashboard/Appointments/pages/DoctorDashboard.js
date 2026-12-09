import React, { useMemo, useState } from "react";
import {
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import Sidebar from "./Sidebar";
import MyAppointments from "./MyAppointments";
import TransferredPatients from "./TransferredPatients";
import CaseSheetPlaceholder from "./CaseSheetPlaceholder";
import "../styles/DoctorDashboard.css";

const DoctorDashboard = () => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const location = useLocation();
  const navigate = useNavigate();

  const menuItems = useMemo(
    () => [
      {
        key: "my-appointments",
        label: "My Appointments",
        path: "/appointments/my-appointments",
      },
      {
        key: "transferred-patients",
        label: "Transferred Patients",
        path: "/appointments/transferred-patients",
      },
    ],
    []
  );

  return (
    <div className="doctor-dashboard-layout">
      <Sidebar
        title="Doctor Dashboard"
        sectionTitle="Appointments"
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        menuItems={menuItems}
        activePath={location.pathname}
        onNavigate={navigate}
      />

      <main className={`doctor-dashboard-content ${sidebarOpen ? "" : "expanded"}`}>
        <Routes>
          <Route
            path="/"
            element={<Navigate to="/appointments/my-appointments" replace />}
          />
          <Route path="/appointments/my-appointments" element={<MyAppointments />} />
          <Route
            path="/appointments/transferred-patients"
            element={<TransferredPatients />}
          />
          <Route path="/casesheet/:patientId" element={<CaseSheetPlaceholder />} />
        </Routes>
      </main>
    </div>
  );
};

export default DoctorDashboard;