import React from "react";
import "./HealthTips.css";
import { FaTooth, FaPumpSoap, FaAppleAlt, FaTint, FaCalendarCheck, FaSmile } from "react-icons/fa";

const tipsData = [
  { title: "Brush Twice Daily", icon: <FaTooth /> },
  { title: "Floss Everyday", icon: <FaSmile /> },
  { title: "Regular Checkups", icon: <FaCalendarCheck /> },
  { title: "Limit Sugary Foods", icon: <FaAppleAlt /> },
  { title: "Stay Hydrated", icon: <FaTint /> },
  { title: "Use Mouthwash", icon: <FaPumpSoap /> }
];

function HealthTips() {
  const duplicatedTips = [...tipsData, ...tipsData];

  return (
    <div id="DentalTips" className="health-container">
      <h2 className="text-center mb-5 fw-bold text-success"> Dental Health Care <span className="mobile-break">Tips</span> </h2>
      <div className="marquee">
        <div className="marquee-content">
          {duplicatedTips.map((tip, index) => (
            <div className="tip-card" key={`tip-${index}`}>
              <div className="icon">{tip.icon}</div>
              <h4>{tip.title}</h4>
            </div>
          ))}
        </div>
      </div>
      <div id="AboutUs"></div>
    </div>
  );
}

export default HealthTips;