import React, { useState } from "react";
import "./Doctors.css";

import FemaleDoctor from "../Assets/doctor_images/FemaleDoctor.png";
import MaleDoctor from "../Assets/doctor_images/MaleDoctor.png";

const Doctors = () => {

  const visibleDoctors = 4;

  const doctorsData = [
    {
      image: MaleDoctor,
      name: "Dr. Jayasimha Raj MDS",
      designation: "Conservative Dentistry & Endodontist",
      experience: "12+ Years Experience"
    },
    {
      image: FemaleDoctor,
      name: "Dr. Asha MDS",
      designation: "Oral & Maxillofacial surgery",
      experience: "8+ Years Experience"
    },
    {
      image: MaleDoctor,
      name: "Dr. Sri Ram MDS",
      designation: "Prosthodontics & Conservative Dentistry",
      experience: "10+ Years Experience"
    },
    {
      image: MaleDoctor,
      name: "Dr. Bharath MDS",
      designation: "Endodontist",
      experience: "6+ Years Experience"
    }
  ];

  const [startIndex, setStartIndex] = useState(0);

  const nextSlide = () => {
    if (startIndex + visibleDoctors < doctorsData.length) {
      setStartIndex(startIndex + 1);
    }
  };

  const prevSlide = () => {
    if (startIndex > 0) {
      setStartIndex(startIndex - 1);
    }
  };

  const currentDoctors = doctorsData.slice(
    startIndex,
    startIndex + visibleDoctors
  );

  const DoctorCard = ({ image, name, designation, experience }) => {
    return (
      <div className="doctor-card">
        <div>
          <div className="doctor-image">
            <img src={image} alt={name} />
          </div>

          <h3 className="doctor-name">{name}</h3>
          <div className="divider"></div>
          <p className="doctor-designation">{designation}</p>
        </div>

        <span className="experience-badge">{experience}</span>
      </div>
    );
  };

  return (
    <section className="doctors-section">
      <h2 className="doctors-title">Meet Our Doctors</h2>

      <div className="doctors-wrapper">

        {startIndex > 0 && (
          <button className="arrow left-arrow" onClick={prevSlide}>
            &#10094;
          </button>
        )}

        <div className="doctors-grid">
          {currentDoctors.map((doctor, index) => (
            <DoctorCard key={index} {...doctor} />
          ))}
        </div>

        {startIndex + visibleDoctors < doctorsData.length && (
          <button className="arrow right-arrow" onClick={nextSlide}>
            &#10095;
          </button>
        )}

      </div>
      <div id="Reviews"></div>
    </section>
    
  );
};

export default Doctors;