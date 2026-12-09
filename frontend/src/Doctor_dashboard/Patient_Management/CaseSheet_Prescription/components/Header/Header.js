import React from 'react';
import './Header.css';
import hospitalLogo from '../../../../../Assets/casesheet_images/hospital-logo.png';
import nabhLogo from '../../../../../Assets/casesheet_images/nabh-logo.png';

function Header({ title }) {
  return (
    <header className="header-container" role="banner">
      <div className="header-top">
        <img src={hospitalLogo} alt="SRM Hospital Logo" className="logo-left" />

        <div className="hospital-text">
          <h2>TRICHY SRM MEDICAL COLLEGE HOSPITAL AND RESEARCH CENTRE</h2>
          <p>SRM Nagar, Trichy-Chennai Highway, Irungalur, Trichy - 621105</p>
          <p>Contact: 0431 2555555 | Toll Free: 1800 599 1111</p>
          {title ? <h3 className="header-page-title">{title}</h3> : null}
        </div>

        <img src={nabhLogo} alt="NABH Accredited" className="logo-right" />
      </div>
    </header>
  );
}

export default Header;
