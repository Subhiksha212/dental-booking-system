import React, { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "../../Hod_dashboard/styles/Sidebar.css";
import logo from "../../Assets/home_images/logo2.png";

const PATIENT_BASE = "/junior-dashboard/new-patients";
const APPOINTMENT_LIST_PATH = "/junior-dashboard/appointment-list";

const JuniorSidebar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [patientOpen, setPatientOpen] = useState(() =>
    location.pathname.startsWith(PATIENT_BASE) ||
    location.pathname.startsWith(APPOINTMENT_LIST_PATH)
  );

  const isActive = (path) => location.pathname.startsWith(path);

  const handleLogout = () => {
    localStorage.clear();
    window.location.replace("/login");
  };

  return (
    <div className="sidebar">
      <img src={logo} alt="logo" className="logo-image" />

      <h2 className="sidebar-title" onClick={() => navigate("/junior-dashboard")}>
        Dashboard
      </h2>

      <div className="sidebar-profile">
        <div>
          <h3>Junior Resident</h3>
          <p>Junior Doctor Portal</p>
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
              className={`menu-item menu-submenu ${isActive(PATIENT_BASE) ? "active" : ""}`}
              onClick={() => navigate(PATIENT_BASE)}
            >
              New Patients
            </li>

            <li
              className={`menu-item menu-submenu ${isActive(APPOINTMENT_LIST_PATH) ? "active" : ""}`}
              onClick={() => navigate(APPOINTMENT_LIST_PATH)}
            >
              Appointment List
            </li>
          </>
        )}

        <li
          className={`menu-item ${isActive("/junior-dashboard/my-casesheets") ? "active" : ""}`}
          onClick={() => navigate("/junior-dashboard/my-casesheets")}
        >
          My Casesheets
        </li>

        <li
          className={`menu-item ${isActive("/junior-dashboard/treatment-list") ? "active" : ""}`}
          onClick={() => navigate("/junior-dashboard/treatment-list")}
        >
          My Treatment List
        </li>
      </ul>

      <button className="sidebar-title" onClick={handleLogout}>
        Logout
      </button>
    </div>
  );
};

export default JuniorSidebar;
