import React, { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "../../Hod_dashboard/styles/Sidebar.css";
import logo from "../../Assets/home_images/logo2.png";
import api from "../../utils/api";

const PATIENT_BASE = "/doctor-dashboard/patient-management";
const FORWARDED_PATH = `${PATIENT_BASE}/forwarded-patients`;

const DoctorSidebar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [patientOpen, setPatientOpen] = useState(() =>
    location.pathname.startsWith(PATIENT_BASE)
  );
  const [appointmentOpen, setAppointmentOpen] = useState(false);
  const [redoCount, setRedoCount] = useState(0);
  const [consultCount, setConsultCount] = useState(0);

  useEffect(() => {
    const fetchCounts = () => {
      api("/doctor/casesheets/redo-count")
        .then((json) => { if (json && json.success) setRedoCount(json.count); })
        .catch(() => setRedoCount(0));
      api("/consulting/pending-count")
        .then((json) => { if (json && json.success) setConsultCount(json.count); })
        .catch(() => setConsultCount(0));
    };

    fetchCounts();
    const interval = setInterval(fetchCounts, 30000);
    return () => clearInterval(interval);
  }, []);

  const isActive = (path) => {
    if (path === "/doctor-dashboard") {
      return location.pathname === path;
    }
    return location.pathname.startsWith(path);
  };

  const handleLogout = () => {
    localStorage.clear();
    window.location.replace("/login");
  };

  return (
    <div className="sidebar">
      <img src={logo} alt="logo" className="logo-image" />

      <h2
        className="sidebar-title"
        onClick={() => navigate("/doctor-dashboard")}
      >
        Dashboard
      </h2>

      <div className="sidebar-profile">
        <div>
          <h3>Doctor</h3>
          <p>Doctor Portal</p>
        </div>
      </div>

      <ul className="sidebar-menu">
        <li
          className="menu-item menu-parent"
          onClick={() => setPatientOpen(!patientOpen)}
        >
          <div className="menu-left">
            <span className="menu-label">Patient Management</span>
          </div>
          <span className="menu-arrow">{patientOpen ? "▼" : "▶"}</span>
        </li>

        {patientOpen && (
          <>
            <li
              className={`menu-item menu-submenu ${
                isActive(PATIENT_BASE) && !isActive(FORWARDED_PATH) ? "active" : ""
              }`}
              onClick={() => navigate(PATIENT_BASE)}
            >
              New Patients
            </li>

            <li
              className={`menu-item menu-submenu ${
                isActive(FORWARDED_PATH) ? "active" : ""
              }`}
              onClick={() => navigate(FORWARDED_PATH)}
            >
              Forwarded Patients
            </li>
          </>
        )}

        <li
          className={`menu-item ${isActive("/doctor-dashboard/casesheet-management") ? "active" : ""}`}
          onClick={() => navigate("/doctor-dashboard/casesheet-management")}
        >
          <div className="menu-left">
            <span className="menu-text">Case Sheet Management</span>
          </div>
          {redoCount > 0 && (
            <span className="casesheet-count-redo">
              {redoCount}
            </span>
          )}
        </li>

        <li
          className="menu-item menu-parent"
          onClick={() => setAppointmentOpen(!appointmentOpen)}
        >
          <div className="menu-left">
            <span className="menu-label">Appointments</span>
          </div>
          <span className="menu-arrow">{appointmentOpen ? "▼" : "▶"}</span>
        </li>

        {appointmentOpen && (
          <>
            <li
              className={`menu-item menu-submenu ${
                isActive("/doctor-dashboard/my-appointments") ? "active" : ""
              }`}
              onClick={() => navigate("/doctor-dashboard/my-appointments")}
            >
              My Appointments
            </li>

            <li
              className={`menu-item menu-submenu ${
                isActive("/doctor-dashboard/transferred-patients") ? "active" : ""
              }`}
              onClick={() => navigate("/doctor-dashboard/transferred-patients")}
            >
              Transferred Patients
            </li>
          </>
        )}

        <li
          className={`menu-item ${isActive("/doctor-dashboard/my-performance") ? "active" : ""}`}
          onClick={() => navigate("/doctor-dashboard/my-performance")}
        >
          My Performance
        </li>

        <li
          className={`menu-item ${isActive("/doctor-dashboard/reports") ? "active" : ""}`}
          onClick={() => navigate("/doctor-dashboard/reports")}
        >
          Reports
        </li>

        <li
          className={`menu-item ${isActive("/doctor-dashboard/treatment-duration") ? "active" : ""}`}
          onClick={() => navigate("/doctor-dashboard/treatment-duration")}
        >
          Treatment Duration
        </li>

        <li
          className={`menu-item ${isActive("/doctor-dashboard/consulting") ? "active" : ""}`}
          onClick={() => navigate("/doctor-dashboard/consulting")}
        >
          <div className="menu-left">
            <span className="menu-text">Consulting Requests</span>
          </div>
          {consultCount > 0 && (
            <span className="casesheet-count-redo">{consultCount}</span>
          )}
        </li>
      </ul>

      <button className="sidebar-title" onClick={handleLogout}>
        Logout
      </button>
    </div>
  );
};

export default DoctorSidebar;
