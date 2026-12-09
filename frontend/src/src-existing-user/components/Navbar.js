import React from "react";
import logo from "../assets/logo2.png";
import userIcon from "../assets/user-icon.png";
import "./Navbar.css";

function Navbar({ patientName, patientId, onBack }) {
  return (
    <nav className="navbar">

      {/* LEFT : LOGO */}
      <div className="nav-left">
        <img src={logo} alt="Hospital Logo" className="nav-logo" />
      </div>

      {/* RIGHT SECTION */}
      {patientName && (
        <div className="nav-right">

          {/* USER INFO */}
          <div className="user-wrapper">
            <img src={userIcon} alt="User" className="user-icon" />

            <div className="user-text">
              <span className="user-name">{patientName}</span>
              <span className="user-id">ID : {patientId}</span>
            </div>
          </div>

          {/* BACK BUTTON */}
          {onBack && (
            <button className="back-btn" onClick={onBack}>
              Back
            </button>
          )}

        </div>
      )}

    </nav>
  );
}

export default Navbar;