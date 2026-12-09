import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./Navbar.css";
import logo from "../Assets/home_images/logo2.png";

function Navbar() {
  const navigate = useNavigate();

  // Google Translate Trigger
  const doGTranslate = (lang_pair) => {
    if (!lang_pair) return;
    const lang = lang_pair.split('|')[1];
    const teCombo = document.querySelector('.goog-te-combo');

    if (!teCombo) {
      setTimeout(() => doGTranslate(lang_pair), 100);
    } else {
      teCombo.value = lang;
      teCombo.dispatchEvent(new Event('change'));
    }
  };

  // Completely remove Google top banner
  useEffect(() => {
    const removeGoogleBanner = () => {
      const banner = document.querySelector("iframe.goog-te-banner-frame");
      if (banner && banner.parentNode) {
        banner.parentNode.removeChild(banner);
      }

      const skipTranslate = document.querySelector(".skiptranslate");
      if (skipTranslate) {
        skipTranslate.style.display = "none";
      }

      document.body.style.top = "0px";
      document.body.style.position = "static";
      document.documentElement.style.marginTop = "0px";
    };

    const interval = setInterval(removeGoogleBanner, 300);

    return () => clearInterval(interval);
  }, []);
 
  // Navbar login button change when user login 
  const patientId = localStorage.getItem("patientId")

  // handling logout
  const handleLogout = () => {
    localStorage.clear();
    window.location.replace("/login");
  };

  return (
    <nav className="navbar navbar-expand-lg custom-navbar fixed-top">
      <div className="container-fluid px-3 px-lg-4">
        <a className="navbar-brand d-flex flex-column align-items-center" href="#home" onClick={() => navigate("/")}>
          <img src={logo} alt="logo" className="logo-image" />
          <span className="dentistry-name">
            Department of Dentistry
          </span>
        </a>
        
        <button
          className="navbar-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#navbarNav"
        >
          <span className="navbar-toggler-icon"></span>
        </button>

        <div
          className="collapse navbar-collapse"
          id="navbarNav"
        >
          <ul className="navbar-nav mx-auto align-items-center text-center">
            <li className="nav-item">
              <a className="nav-link" onClick={()=>{navigate("/")}} href="#home">Home</a>
            </li>
            <li className="nav-item">
              <a className="nav-link"  onClick={()=>{navigate("/")}} href="#services">Services</a>
            </li>
            <li className="nav-item">
              <a className="nav-link"  onClick={()=>{navigate("/")}} href="#doctors">Doctors</a>
            </li>
            <li className="nav-item">
              <a className="nav-link"  onClick={()=>{navigate("/")}} href="#AboutUs">About Us</a>
            </li>
            <li className="nav-item">
              <a className="nav-link"  onClick={()=>{navigate("/")}} href="#Reviews">Reviews</a>
            </li>
            <li className="nav-item">
              <a className="nav-link"  onClick={()=>{navigate("/")}} href="#Contact">Contact Us</a>
            </li>
          </ul>

          <div className="navbar-actions">
            {patientId ? (
              <button className="btn hospital-btn" onClick={handleLogout}>
                Logout
              </button>
            ):(
              <button className="btn hospital-btn" onClick={() => navigate("/login")}>
                Login
              </button>
            )}

            {/* Language Buttons */}
            <div className="language-switcher">
              <button type="button" onClick={() => doGTranslate("en|ta")}>
                தமிழ்
              </button>
              <button type="button" onClick={() => doGTranslate("en|en")}>
                English
              </button>
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;
