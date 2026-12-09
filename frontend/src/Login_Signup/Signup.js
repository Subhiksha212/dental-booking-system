import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Header from "./Header";
import { registerPatient, checkEmailExists } from "./Main_login_signup";
import "./Main_login_signup.css";
import { API_ORIGIN } from "../utils/api";

const BASE = `${API_ORIGIN}/api/auth`;

export default function Signup() {
  const [signupData, setSignupData]       = useState({});
  const [otp, setOtp]                     = useState(["", "", "", ""]);
  const [otpSent, setOtpSent]             = useState(false);
  const [otpVerified, setOtpVerified]     = useState(false);
  const [otpVerificationToken, setOtpVerificationToken] = useState("");
  const [resendTimer, setResendTimer]     = useState(0);
  const [shake, setShake]                 = useState(false);
  const [loading, setLoading]             = useState(false);
  const [showPassword, setShowPassword]   = useState(false);
  const [showConfirm, setShowConfirm]     = useState(false);
  const navigate = useNavigate();
  const passwordRef = useRef(null);
  const otpRefs     = useRef([]);

  /* ---- resend timer ---- */
  useEffect(() => {
    if (resendTimer <= 0) return;
    const t = setInterval(() => setResendTimer((n) => n - 1), 1000);
    return () => clearInterval(t);
  }, [resendTimer]);

  /* ---- OTP input navigation ---- */
  const handleOtpChange = (val, i) => {
    if (!/^\d?$/.test(val)) return;
    const next = [...otp];
    next[i] = val;
    setOtp(next);
    if (val && i < 3) otpRefs.current[i + 1]?.focus();
  };

  const handleOtpKeyDown = (e, i) => {
    if (e.key === "Backspace" && !otp[i] && i > 0) otpRefs.current[i - 1]?.focus();
  };

  const canSendOtp = signupData.firstName && signupData.phone && signupData.email;

  /* ---- Send OTP ---- */
  const sendOtp = async () => {
    if (!canSendOtp) return;
    setLoading(true);
    try {
      const res  = await fetch(`${BASE}/send-signup-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: signupData.email }),
      });
      const json = await res.json();
      if (json.success) {
        setOtpSent(true);
        setOtp(["", "", "", ""]);
        setResendTimer(60);
        setTimeout(() => otpRefs.current[0]?.focus(), 100);
      } else {
        alert(json.message || "Failed to send OTP");
      }
    } catch {
      alert("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  /* ---- Verify OTP ---- */
  const verifyOtp = async () => {
    const code = otp.join("");
    if (code.length < 4) { alert("Enter the 4-digit OTP"); return; }
    setLoading(true);
    try {
      const res  = await fetch(`${BASE}/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: signupData.email, otp: code, purpose: "signup" }),
      });
      const json = await res.json();
      if (json.success) {
        setOtpVerified(true);
        if (json.otpVerificationToken) setOtpVerificationToken(json.otpVerificationToken);
        setTimeout(() => passwordRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }), 200);
      } else {
        setShake(true);
        setTimeout(() => { setShake(false); setOtp(["", "", "", ""]); otpRefs.current[0]?.focus(); }, 500);
        alert(json.message || "Invalid OTP");
      }
    } catch {
      alert("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  /* ---- Signup ---- */
  const handleSignup = async () => {
    if (!otpVerified) { alert("Verify OTP first"); return; }
    if (!signupData.password) { alert("Please enter a password"); return; }
    if (signupData.password !== signupData.confirmPassword) { alert("Passwords do not match"); return; }

    const emailExists = await checkEmailExists(signupData.email);
    if (emailExists) { alert("Email already registered"); return; }

    setLoading(true);
    const result = await registerPatient({
      firstName: signupData.firstName,
      lastName:  signupData.lastName || "",
      phone:     signupData.phone,
      email:     signupData.email,
      password:  signupData.password,
      otpVerificationToken,
    });
    setLoading(false);

    if (result.success) {
      if (result.data?.token) {
        localStorage.setItem("authToken", result.data.token);
      }
      localStorage.setItem("userRole", "patient");
      localStorage.setItem("patientId", result.patientId || "");
      localStorage.setItem("patientDbId", String(result.data?.patient_db_id || ""));
      localStorage.setItem("patientName", `${signupData.firstName || ""} ${signupData.lastName || ""}`.trim());
      localStorage.setItem("patientEmail", signupData.email || "");
      localStorage.setItem("patientPhone", signupData.phone || "");
      window.location.replace("/personal-info");
    } else {
      alert("Signup failed: " + result.error);
    }
  };

  return (
    <div className="login-signup-page mt-5">
      <div className="container">
        <div className="card">
          <Header title="Sign Up" />

          {/* First Name */}
          <div className="input-wrapper">
            <input
              className="input"
              placeholder="First Name *"
              value={signupData.firstName || ""}
              onChange={(e) => setSignupData({ ...signupData, firstName: e.target.value })}
              disabled={otpSent}
            />
          </div>

          {/* Last Name */}
          <div className="input-wrapper">
            <input
              className="input"
              placeholder="Last Name (Optional)"
              value={signupData.lastName || ""}
              onChange={(e) => setSignupData({ ...signupData, lastName: e.target.value })}
              disabled={otpSent}
            />
          </div>

          {/* Phone */}
          <div className="input-wrapper">
            <input
              className="input"
              placeholder="Phone number *"
              value={signupData.phone || ""}
              onChange={(e) => setSignupData({ ...signupData, phone: e.target.value })}
              disabled={otpSent}
            />
          </div>

          {/* Email */}
          <div className="input-wrapper">
            <input
              className="input"
              placeholder="E-mail ID *"
              value={signupData.email || ""}
              onChange={(e) => setSignupData({ ...signupData, email: e.target.value })}
              disabled={otpSent}
            />
          </div>

          {/* Send OTP button */}
          {!otpSent && (
            <button
              className="btn btn-warning"
              onClick={sendOtp}
              disabled={!canSendOtp || loading}
            >
              {loading ? "Sending..." : "Send OTP"}
            </button>
          )}

          {/* OTP section */}
          {otpSent && !otpVerified && (
            <div className="otp-section">
              <p style={{ textAlign: "center", color: "#555", marginBottom: 12 }}>
                OTP sent to <strong>{signupData.email}</strong>
              </p>

              <div className={`otp-inputs ${shake ? "shake" : ""}`}>
                {otp.map((digit, i) => (
                  <input
                    key={i}
                    ref={(el) => (otpRefs.current[i] = el)}
                    value={digit}
                    maxLength={1}
                    className="otp-box"
                    onChange={(e) => handleOtpChange(e.target.value, i)}
                    onKeyDown={(e) => handleOtpKeyDown(e, i)}
                  />
                ))}
              </div>

              <button className="btn btn-primary" onClick={verifyOtp} disabled={loading}>
                {loading ? "Verifying..." : "Verify OTP"}
              </button>

              <button
                className="btn btn-link"
                onClick={sendOtp}
                disabled={resendTimer > 0 || loading}
                style={{ marginTop: "8px" }}
              >
                {resendTimer > 0 ? `Resend OTP in ${resendTimer}s` : "Resend OTP"}
              </button>
            </div>
          )}

          {/* Password section — shown after OTP verified */}
          {otpVerified && (
            <>
              <p style={{ textAlign: "center", color: "#2f8f83", fontWeight: 600 }}>
                ✓ Email Verified
              </p>

              <div className="input-wrapper">
                <input
                  ref={passwordRef}
                  type={showPassword ? "text" : "password"}
                  className="input input-with-toggle"
                  placeholder="Enter your password *"
                  value={signupData.password || ""}
                  onChange={(e) => setSignupData({ ...signupData, password: e.target.value })}
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((v) => !v)}
                  tabIndex={-1}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>

              <div className="input-wrapper">
                <input
                  type={showConfirm ? "text" : "password"}
                  className="input input-with-toggle"
                  placeholder="Confirm password *"
                  value={signupData.confirmPassword || ""}
                  onChange={(e) => setSignupData({ ...signupData, confirmPassword: e.target.value })}
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowConfirm((v) => !v)}
                  tabIndex={-1}
                  aria-label={showConfirm ? "Hide password" : "Show password"}
                >
                  {showConfirm ? "Hide" : "Show"}
                </button>
              </div>
            </>
          )}

          <button
            className="btn btn-primary"
            onClick={handleSignup}
            disabled={!otpVerified || loading}
          >
            {loading ? "Signing up..." : "Sign Up"}
          </button>

          <div className="back-login">
            <span>Back to</span>
            <button className="login-link" onClick={() => navigate("/login")}>Login</button>
          </div>
        </div>
      </div>
    </div>
  );
}
