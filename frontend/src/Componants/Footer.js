import React from "react";
import "./Footer.css";

function Footer() {
  return (
    <footer className="footer-section text-white">

      <div className="container py-5">
        <div className="row">
          <div className="col-lg-3 col-md-6 mb-4">
            <h5 className="fw-bold mb-2">SRM dental hospital</h5>
            <p className="footer-location">Irungalur, Trichy</p>
            <p className="footer-text">Leading multi-specialty dental clinic offering advanced dental care with the latest technology and experienced specialists.</p>
            <div className="social-icons mt-3">
              <i className="bi bi-facebook"></i>
              <i className="bi bi-instagram"></i>
              <i className="bi bi-twitter"></i>
              <i className="bi bi-youtube"></i>
              <i className="bi bi-linkedin"></i>
            </div>
          </div>
          <div className="col-lg-3 col-md-6 mb-4">
            <h5 className="fw-bold mb-3">Quick Links</h5>
            <ul className="footer-links">
              <a href="#home"><li>Home</li></a> 
              <a href="#AboutUs"><li>About Us</li></a>
              <a href="#doctors"><li>Our Doctors</li></a>
              <a href="#services"><li>Services</li></a>
              <a href="#DentalTips"><li>Dental Tips</li></a>
              <a href="#contact"><li>Contact Us</li></a>
            </ul>
          </div>

          <div className="col-lg-3 col-md-6 mb-4">
            <h5 className="fw-bold mb-3">Our Services</h5>
            <ul className="footer-links">
              <li>General Dentistry</li>
              <li>Cosmetic Dentistry</li>
              <li>Orthodontics</li>
              <li>Dental Implants</li>
              <li>Root Canal Treatment</li>
              <li>Gum Treatment</li>
              <li>Oral Surgery</li>
              <li>Pediatric Dentistry</li>
            </ul>
          </div>

          <div className="col-lg-3 col-md-6 mb-4">
            <h5 className="fw-bold mb-3">Contact Us</h5>
            <p>XQ34+F6W, Chennai - Trichy Highway, SRM Nagar,  Irungalur,<br/> Tamil Nadu 621105</p>

            <p><i className="bi bi-telephone-fill me-2"></i> <a href="tel:+9104312258738" className="footer-contact-link">+91 04312258738</a></p>
            <p><i className="bi bi-envelope-fill me-2"></i> <a href="mailto:srmhospital@gmail.com" className="footer-contact-link">srmhospital@gmail.com</a></p>
            <p>Mon-Sat: 10:00 AM - 2:00 PM<br/> 4:00 PM - 8:00 PM<br/>Schedule: By Appointment</p>
          </div>

        </div>

        <hr className="footer-divider" />

        <div className="d-flex flex-column flex-md-row justify-content-between align-items-center pt-3">
          <p className="mb-2 mb-md-0">
            © 2026 SRM Dental Hospital. All rights reserved.
          </p>

          <div className="footer-bottom-links">
            <span>Privacy Policy</span>
            <span>Terms of Service</span>
            <span>Sitemap</span>
          </div>
        </div>

      </div>

    </footer>
  );
}

export default Footer;