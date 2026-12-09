import React, { useState } from "react";
import "./Login.css";
import logo from "../assets/logo2.png";
import { API_ORIGIN } from "../../utils/api";

export default function Login({ email, setEmail, password, setPassword, setView }) {
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) { setError("Please enter credentials"); return; }
    setError(""); setLoading(true);
    try {
      const res = await fetch(`${API_ORIGIN}/api/patients/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ login: email, password }),
      });
      const data = await res.json();
      if (!data.success) { setError(data.message || "Login failed"); setLoading(false); return; }
      const u = data.user;
      if (data.token) {
        localStorage.setItem("authToken", data.token);
      }
      localStorage.setItem("userRole", "patient");
      localStorage.setItem("patientId", u.patient_id || "");
      localStorage.setItem("patientDbId", String(u.id || ""));
      localStorage.setItem("patientName", `${u.first_name || ""} ${u.last_name || ""}`.trim());
      localStorage.setItem("patientEmail", u.email || "");
      localStorage.setItem("patientPhone", u.phone || "");
      setView("dashboard");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <img src={logo} alt="logo" className="login-logo" />
        <h2 className="login-header">Patient Login</h2>
        <form onSubmit={handleSubmit}>
          <input type="text" placeholder="Email / Patient ID / Phone" value={email}
            onChange={(e) => setEmail(e.target.value)} className="login-input" required />
          <div className="password-box">
            <input type={showPassword ? "text" : "password"} placeholder="Password"
              value={password} onChange={(e) => setPassword(e.target.value)}
              className="login-input" required />
            <span className="show-btn" onClick={() => setShowPassword(!showPassword)}>
              {showPassword ? "Hide" : "Show"}
            </span>
          </div>
          {error && <p style={{ color: "#e53935", fontSize: "13px", margin: "0" }}>{error}</p>}
          <p className="forgot" onClick={() => setView("reset")}>Forgot Password?</p>
          <button type="submit" className="login-btn" disabled={loading}>
            {loading ? "Logging in..." : "LOGIN"}
          </button>
        </form>
      </div>
    </div>
  );
}
