import React, { useState, useEffect } from "react";
import Header from "./Header";
import { getPatientById, updatePatient } from "./Main_login_signup";
import { useNavigate } from "react-router-dom";
import "./Main_login_signup.css";
export default function PersonalInfo() {
    const navigate= useNavigate()
    const [formData, setFormData] = useState({
    name: "",
    gender: "",
    dob: "",
    doorNo: "",
    street: "",
    city: "",
    state: "",
    postalCode: "",
    country: "",
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPatientData = async () => {
      const patientId = localStorage.getItem("patientId");
      if (!patientId) {
        alert("No patient logged in");
        return;
      }

      const result = await getPatientById(patientId);
      if (result.success) {
        const patient = result.patient;
        setFormData({
          name: `${patient.first_name || ""}${patient.last_name ? " " + patient.last_name : ""}`.trim(),
          gender: patient.gender || "",
          dob: patient.dob ? String(patient.dob).slice(0, 10) : "",
          doorNo: patient.door_no || "",
          street: patient.street || "",
          city: patient.city || "",
          state: patient.state || "",
          postalCode: patient.postal_code || "",
          country: patient.country || "",
        });
      } else {
        alert("Failed to fetch patient data: " + result.error);
      }
      setLoading(false);
    };

    fetchPatientData();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSave = async () => {
    if (!formData.gender || !formData.dob) {
      alert("Please fill required fields ❌");
      return;
    }
    const patientDbId = localStorage.getItem("patientDbId");
    if (!patientDbId) {
      alert("Patient DB ID missing. Please log out and log in again.");
      return;
    }

    const [firstName, ...lastNameParts] = formData.name.split(" ");
    const lastName = lastNameParts.join(" ");

    const result = await updatePatient(patientDbId, {
      first_name: firstName,
      last_name: lastName,
      gender: formData.gender,
      dob: formData.dob,
      door_no: formData.doorNo,
      street: formData.street,
      city: formData.city,
      state: formData.state,
      postal_code: formData.postalCode,
      country: formData.country,
    });

    if (result.success) {
      alert("Personal Information Saved Successfully ✅");
      navigate("/book-appointment");
    } else {
      alert("Failed to save: " + result.error);
    }
  };

  return (
    <div className="login-signup-page">
      <div className="container">
        <div className="card">
          <Header title="Personal Information" />

      {loading ? (
        <div style={{ textAlign: "center", padding: "40px" }}>
          <p>Loading patient data...</p>
        </div>
      ) : (
      <div className="form-container">
        {/* Name */}
        <input className="input" value={formData.name} readOnly />

        {/* Gender */}
        <select
          className="input"
          name="gender"
          value={formData.gender}
          onChange={handleChange}
        >
          <option value="">Select Gender</option>
          <option>Male</option>
          <option>Female</option>
          <option>Others</option>
        </select>

        {/* DOB */}
        <input
          type="date"
          className="input"
          name="dob"
          value={formData.dob}
          onChange={handleChange}
        />

        {/* Door No */}
        <input
          className="input"
          placeholder="Door No"
          name="doorNo"
          value={formData.doorNo}
          onChange={handleChange}
        />

        {/* Street */}
        <input
          className="input"
          placeholder="Street Name"
          name="street"
          value={formData.street}
          onChange={handleChange}
        />

        {/* City + State */}
        <div className="row">
          <input
            className="input"
            placeholder="City / District"
            name="city"
            value={formData.city}
            onChange={handleChange}
          />
          <input
            className="input"
            placeholder="State / Province"
            name="state"
            value={formData.state}
            onChange={handleChange}
          />
        </div>

        {/* Postal + Country */}
        <div className="row">
          <input
            className="input"
            placeholder="Postal Code"
            name="postalCode"
            value={formData.postalCode}
            onChange={handleChange}
          />
          <input
            className="input"
            placeholder="Country"
            name="country"
            value={formData.country}
            onChange={handleChange}
          />
        </div>

        <button className="save-btn" onClick={handleSave}>
          SAVE
        </button>
      </div>
      )}

      {/* 🔥 EXACT STYLING FROM IMAGE */}
      <style>{`

.input {
  width: 100%;
  padding: 10px 14px;
  margin-bottom: 18px;
  border-radius: 8px;
  border: 1px solid #dcdcdc;
  font-size: 14px;
  outline: none;
  background: #fafafa;
  box-sizing: border-box;
}

.input:focus {
  border-color: #3aa37a;
  background: #fff;
}

select.input {
  appearance: none;
}

/* 🔥 Keep container centered */
.form-container {
  max-width: 420px;
  margin: 25px auto;
}

/* 🔥 GRID instead of flex */
.row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 18px;
  margin-bottom: 18px;
}

.row .input {
  margin-bottom: 0;
}

.save-btn {
  width: 70%;
  padding: 14px;
  background: #3aa37a;
  color: white;
  border: none;
  border-radius: 12px;
  font-size: 16px;
  font-weight: 450;
  cursor: pointer;
  transition: 0.3s ease;
  box-shadow: 0 6px 15px rgba(0,0,0,0.1);
}

.save-btn:hover {
  background: #2e8b57;
  transform: translateY(-2px);
}      `}</style>
        </div>
      </div>
    </div>
  );
}