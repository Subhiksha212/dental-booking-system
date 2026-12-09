import React, { useEffect, useState } from "react";
import "../styles/Sidebar.css";
import { useLocation, useNavigate } from "react-router-dom";
import logo from "../../Assets/home_images/logo2.png";
import api from "../../utils/api";

const PATIENT_BASE = "/hod-dashboard/patient-management";
const FORWARDED_PATH = `${PATIENT_BASE}/forwarded-patients`;

const Sidebar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [pendingCount, setPendingCount] = useState(0);
  const [consultCount, setConsultCount] = useState(0);
  const [showAppointments, setShowAppointments] = useState(false);
  const [patientOpen, setPatientOpen] = useState(() =>
    location.pathname.startsWith(PATIENT_BASE)
  );

  useEffect(() => {
    const fetchCounts = () => {
      api('/hod/casesheets/pending-count')
        .then((json) => { if (json && json.success) setPendingCount(json.count); })
        .catch(() => setPendingCount(0));
      api('/consulting/pending-count')
        .then((json) => { if (json && json.success) setConsultCount(json.count); })
        .catch(() => setConsultCount(0));
    };

    fetchCounts();
    const interval = setInterval(fetchCounts, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (location.pathname.startsWith("/hod-dashboard/appointments")) {
      setShowAppointments(true);
    }
  }, [location.pathname]);

  const isActive = (path) => {
    if (path === "/hod-dashboard") {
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
        onClick={() => navigate("/hod-dashboard")}
      >
        Dashboard
      </h2>

      <div className="sidebar-profile">
        <div>
          <h3>HOD</h3>
          <p>HOD - Oral Surgery</p>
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
          className={`menu-item ${
            isActive("/hod-dashboard/casesheet-management") ? "active" : ""
          }`}
          onClick={() => navigate("/hod-dashboard/casesheet-management")}
        >
          <div className="menu-left">
            <span className="menu-label">Casesheet Management</span>
          </div>
          {pendingCount > 0 && (
            <span className="casesheet-count">
              {pendingCount}
            </span>
          )}
        </li>

        <li
          className="menu-item menu-parent"
          onClick={() => setShowAppointments(!showAppointments)}
        >
          <div className="menu-left">
            <span className="menu-label">Appointments</span>
          </div>
          <span className="menu-arrow">{showAppointments ? "▼" : "▶"}</span>
        </li>

        {showAppointments && (
          <>
            <li
              className={`menu-item menu-submenu ${
                isActive("/hod-dashboard/appointments/my") ? "active" : ""
              }`}
              onClick={() => navigate("/hod-dashboard/appointments/my")}
            >
              My Appointments
            </li>
            <li
              className={`menu-item menu-submenu ${
                isActive("/hod-dashboard/appointments/doctor") ? "active" : ""
              }`}
              onClick={() => navigate("/hod-dashboard/appointments/doctor")}
            >
              Doctor Appointments
            </li>
            <li
              className={`menu-item menu-submenu ${
                isActive("/hod-dashboard/appointments/transfer") ? "active" : ""
              }`}
              onClick={() => navigate("/hod-dashboard/appointments/transfer")}
            >
              Appointment Transfer
            </li>
          </>
        )}

        <li
          className={`menu-item ${
            isActive("/hod-dashboard/doctor-analysis") ? "active" : ""
          }`}
          onClick={() => navigate("/hod-dashboard/doctor-analysis")}
        >
          Doctor Analysis
        </li>

        <li
          className={`menu-item ${
            isActive("/hod-dashboard/reports") ? "active" : ""
          }`}
          onClick={() => navigate("/hod-dashboard/reports")}
        >
          Reports
        </li>

        <li
          className={`menu-item ${
            isActive("/hod-dashboard/assign-doctor") ? "active" : ""
          }`}
          onClick={() => navigate("/hod-dashboard/assign-doctor")}
        >
          Assign a Doctor
        </li>

        <li
          className={`menu-item ${
            isActive("/hod-dashboard/treatment-duration") ? "active" : ""
          }`}
          onClick={() => navigate("/hod-dashboard/treatment-duration")}
        >
          Treatment Duration
        </li>

        <li
          className={`menu-item ${
            isActive("/hod-dashboard/consulting") ? "active" : ""
          }`}
          onClick={() => navigate("/hod-dashboard/consulting")}
        >
          <div className="menu-left">
            <span className="menu-label">Consulting Requests</span>
          </div>
          {consultCount > 0 && (
            <span className="casesheet-count">{consultCount}</span>
          )}
        </li>

      </ul>

      <button className="sidebar-title" onClick={handleLogout}>
        Logout
      </button>
    </div>
  );
};

export default Sidebar;