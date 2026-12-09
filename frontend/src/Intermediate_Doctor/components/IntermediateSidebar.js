import React, { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "../../Hod_dashboard/styles/Sidebar.css";
import logo from "../../Assets/home_images/logo2.png";
import api from "../../utils/api";
const IntermediateSidebar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [pendingCount, setPendingCount] = useState(4); /* mock fallback */

  useEffect(() => {
    api("/intermediate/dashboard")
      .then((res) => { if (res?.success) setPendingCount(res.data.pending); })
      .catch((err) => console.error("Error loading pending count:", err));
  }, []);

  const isActive = (path) => location.pathname.startsWith(path);

  const handleLogout = () => {
    localStorage.clear();
    window.location.replace("/login");
  };

  return (
    <div className="sidebar">
      <img src={logo} alt="logo" className="logo-image" />

      <h2 className="sidebar-title" onClick={() => navigate("/intermediate-dashboard")}>
        Dashboard
      </h2>

      <div className="sidebar-profile">
        <div>
          <h3>Intermediate OP</h3>
          <p>Intermediate Doctor Portal</p>
        </div>
      </div>

      <ul className="sidebar-menu">
        <li
          className={`menu-item ${isActive("/intermediate-dashboard/pending") ? "active" : ""}`}
          onClick={() => navigate("/intermediate-dashboard/pending")}
        >
          <div className="menu-left">
            <span className="menu-text">Pending Reviews</span>
          </div>
          {pendingCount > 0 && (
            <span className="casesheet-count-redo">{pendingCount}</span>
          )}
        </li>

        <li
          className={`menu-item ${isActive("/intermediate-dashboard/consulting") ? "active" : ""}`}
          onClick={() => navigate("/intermediate-dashboard/consulting")}
        >
          Consulting
        </li>
      </ul>

      <button className="sidebar-title" onClick={handleLogout}>
        Logout
      </button>
    </div>
  );
};

export default IntermediateSidebar;
