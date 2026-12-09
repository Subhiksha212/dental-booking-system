import React from 'react';
import { useNavigate } from 'react-router-dom';
import logo from '../../../../Assets/home_images/logo2.png';
import './Navbar.css';
import { patientManagementPath } from '../../routes';

function Navbar() {
  const navigate = useNavigate();

  return (
    <nav className="navbar" role="navigation" aria-label="Patient management navigation">
      <div className="nav-left">
        <img src={logo} alt="Hospital Logo" className="nav-logo" />
      </div>

      <h1 className="nav-title">PATIENT MANAGEMENT</h1>

      <div className="nav-right">
        <button type="button" className="back-btn" onClick={() => navigate(patientManagementPath())}>
          Back
        </button>
      </div>
    </nav>
  );
}

export default Navbar;
