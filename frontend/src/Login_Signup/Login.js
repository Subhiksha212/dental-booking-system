import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import Header from "./Header";
import { loginUser, loginPatient } from "./Main_login_signup";
import "./Main_login_signup.css";

export default function Login() {
  const [email, setEmail] = useState("");       // used for staff; patients can type email/phone/patientId
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    // Try staff login first (JWT) — only for doctor/hod
    const staffResult = await loginUser(email, password);
    if (staffResult?.success && staffResult.user?.role !== "patient") {
      const { token, user } = staffResult;
      localStorage.setItem("authToken", token);
      localStorage.setItem("userRole", user.role);
      localStorage.setItem("userId", String(user.id));
      localStorage.setItem("userName", user.name || "");
      setLoading(false);
      if (user.role === "doctor") {
        localStorage.setItem("doctorId", String(user.doctor_id || ""));
        localStorage.setItem("doctorName", user.name || "");
        window.location.replace("/doctor-dashboard");
      } else if (user.role === "hod") {
        window.location.replace("/hod-dashboard");
      } else if (user.role === "xray_technician") {
        window.location.replace("/xray-dashboard");
      } else if (user.role === "junior_resident") {
        window.location.replace("/junior-dashboard");
      } else if (user.role === "intermediate_op") {
        window.location.replace("/intermediate-dashboard");
      }
      return;
    }

    // Try patient login
    const patResult = await loginPatient(email, password);
    setLoading(false);
    if (patResult?.success) {
      const u = patResult.user;
      if (patResult.token) {
        localStorage.setItem("authToken", patResult.token);
      }
      localStorage.setItem("userRole", "patient");
      localStorage.setItem("patientId", u.patient_id || "");
      localStorage.setItem("patientDbId", String(u.id || ""));
      localStorage.setItem("patientName", `${u.first_name || ""} ${u.last_name || ""}`.trim());
      localStorage.setItem("patientEmail", u.email || "");
      localStorage.setItem("patientPhone", u.phone || "");
      window.location.replace("/existing-user");
      return;
    }

    setError("Invalid credentials");
  };

  return (
    <div className="login-signup-page">
      <div className="container">
        <div className="card">
          <Header title="Login" />

          <form onSubmit={handleSubmit}>
            <div className="input-wrapper">
              <input
                type="text"
                placeholder="Email / Patient ID / Phone"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input"
                required
              />
            </div>

            <div className="input-wrapper">
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input"
                required
              />
              <span
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? "Hide" : "Show"}
              </span>
            </div>

            {error && <p className="password-hint" style={{ color: "red" }}>{error}</p>}

            <p className="forget" onClick={() => navigate("/reset-password")}>
              Forgot Password?
            </p>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading}
            >
              {loading ? "Logging in..." : "LOGIN"}
            </button>

            <p className="switch-text">
              Don't have an account?{" "}
              <span onClick={() => navigate("/signup")}>Sign Up</span>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
