import React, { useState } from "react";
import "./AboutUs.css";
import aboutImage from "../Assets/home_images/home_background.jpg";

const AboutUs = () => {
  const [showMore, setShowMore] = useState(false);

  return (
    <section id="AboutUs" className="about-section">
      <div className="about-container">

        {/* LEFT SIDE */}
        <div className="about-left">
          
          <h2>About Us</h2>
          <div className="divider"></div>

          <p className="about-text">
            Dedicated to providing high-quality, patient-centered medical care,
            our hospital combines advanced medical technology with compassionate service.
            Our experienced team ensures safety, comfort, and excellence in every treatment.
          </p>

          <div className="features">
            <div className="feature-item">✔ Patient-Centered Care</div>
            <div className="feature-item">✔ Advanced Medical Technology</div>
            <div className="feature-item">✔ 24/7 Emergency Support</div>
            <div className="feature-item">✔ Experienced Specialists</div>
          </div>
        </div>

        {/* RIGHT SIDE */}
        <div className="about-right">
          <img src={aboutImage} alt="Hospital" />
        </div>
      </div>

      {/* STATS */}
      <div className="stats-container">
        <div className="stat">
          <h3>15+</h3>
          <p>Years of Experience</p>
        </div>

        <div className="stat">
          <h3>10,000+</h3>
          <p>Patients Treated</p>
        </div>

        <div className="stat">
          <h3>20+</h3>
          <p>Specialized Services</p>
        </div>

        <button
          className="learn-btn"
          onClick={() => setShowMore(!showMore)}
        >
          {showMore ? "Show Less ←" : "Learn More →"}
        </button>
      </div>

      {/* EXPANDABLE CONTENT */}
      {showMore && (
        <div className="learn-more-content">
          <h3>Our Mission & Vision</h3>
          <p>
            Our mission is to provide world-class healthcare services
            with integrity, compassion, and excellence. We strive to
            continuously innovate and improve patient outcomes through
            advanced medical research and technology.
          </p>

          <div className="extra-features">
            <div>✔ International Treatment Standards</div>
            <div>✔ Modern ICU & Surgical Units</div>
            <div>✔ Dedicated Patient Support Team</div>
            <div>✔ Digital Health Records System</div>
          </div>
        </div>
      )}
      <div id="doctors"></div> 
    </section>
  );
};

export default AboutUs;