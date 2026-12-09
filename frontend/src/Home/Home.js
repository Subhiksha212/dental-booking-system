import React from "react";
import "./Home.css";
import homeImage from "../Assets/home_images/home_background.jpg";
import { useNavigate } from "react-router-dom";
import Services from "./Services";
import HealthTips from "./HealthTips";
import { useState } from "react";
import Contact from "./Contact";
import AboutUs from "./AboutUs ";
import Reviews from "./Reviews";
import Doctors from "./Doctor";

function Home() {
  const [clicked, setClicked] = useState(false);
  const navigate = useNavigate();
  const bookingOverlay = {
  position: "fixed",
  top: 0,
  left: 0,
  width: "100%",
  height: "100%",
  background: "rgba(18, 38, 63, 0.75)",  // darker blue tone overlay
  backdropFilter: "blur(6px)",
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  zIndex: 1000,
  padding: "20px",
  animation: "fadeIn 0.3s ease-in-out"
};
 const bookingModal = {
  background: "#ffffff",
  padding: "40px 35px",
  borderRadius: "18px",
  width: "100%",
  maxWidth: "350px",
  textAlign: "center",

  /* Subtle green edge glow (very soft) */
  border: "1px solid rgba(46, 139, 87, 0.25)",
  boxShadow: `
    0 15px 40px rgba(0,0,0,0.25),
    0 0 25px rgba(46, 139, 87, 0.15)
  `,

  transition: "all 0.3s ease-in-out"
};
  const button = {
  width: "100%",
  margin: "18px 0",
  padding: "14px",
  borderRadius: "10px",
  fontWeight: "600",
  fontSize: "16px",
  letterSpacing: "0.5px",
  transition: "all 0.3s ease"
};
  return (
    <>
      <section id="home" className="home-section d-flex align-items-center justify-content-center text-center">
        <img src={homeImage} alt="hospital" className="home-bg" />
        <div className="home-overlay">
        </div>
        {clicked &&
        (<div style={bookingOverlay} className="booking-overlay" onClick={()=>setClicked(false)}>
          <div style={bookingModal} className="booking-modal" onClick={(e)=>e.stopPropagation()}>
            <h2 className="fw-bold mb-5">Book Your Appointment</h2>
            <button style={button} className="hospital-btn" onClick={()=>{navigate("/login")}} >Existing Patient</button>
            <button style={button} className="hospital-btn" onClick={()=>{navigate("/signup")}}>New Patient</button>
          </div>
        </div>
        )}
        <div className="container home-content text-white">
          <h1 className="fw-bold mb-3">TRICHY SRM MEDICAL COLLEGE<br/> HOSPITAL AND RESEARCH CENTRE</h1>
          {/* <p className="lead mb-5"> Department of dentistry informed consent for dental treatment</p> */}
          <button className="btn hospital-btn px-4 mt-5 py-2 "
          onClick={() => {
          setClicked(true);}}>
            Book Appointment
          </button>

        </div>
      </section>
      <div id="services"></div>
      <Services/>
      <HealthTips />
      <AboutUs />
      <Doctors/>
      <Reviews />
      <h2 className="text-center  mb-5 mt-3 fw-bold text-success">Contact Us</h2>
      <Contact />
    </>
  );
}

export default Home;