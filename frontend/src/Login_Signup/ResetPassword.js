import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import Header from "./Header";
import "./Main_login_signup.css";
import { API_ORIGIN } from "../utils/api";

const BASE = `${API_ORIGIN}/api/auth`;

export default function ResetPassword() {
  const [email, setEmail]               = useState("");
  const [otpSent, setOtpSent]           = useState(false);
  const [otp, setOtp]                   = useState(["", "", "", ""]);
  const [otpVerified, setOtpVerified]   = useState(false);
  const [newPassword, setNewPassword]   = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [resendTimer, setResendTimer]   = useState(0);
  const [loading, setLoading]           = useState(false);
  const navigate = useNavigate();
  const otpRefs = useRef([]);

  /* ---- password rules ---- */
  const rules = {
    length: newPassword.length >= 8,
    upper:  /[A-Z]/.test(newPassword),
    lower:  /[a-z]/.test(newPassword),
    number: /[0-9]/.test(newPassword),
  };
  const isStrongPassword = Object.values(rules).every(Boolean);
  const passwordsMatch   = newPassword && newPassword === confirmPassword;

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

  /* ---- API calls ---- */
  const handleSendOtp = async () => {
    if (!email.trim()) { alert("Enter your email"); return; }
    setLoading(true);
    try {
      const res  = await fetch(`${BASE}/send-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const json = await res.json();
      if (json.success) {
        setOtpSent(true);
        setResendTimer(60);
        setOtp(["", "", "", ""]);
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

  const handleVerifyOtp = async () => {
    const code = otp.join("");
    if (code.length < 4) { alert("Enter the 4-digit OTP"); return; }
    setLoading(true);
    try {
      const res  = await fetch(`${BASE}/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp: code }),
      });
      const json = await res.json();
      if (json.success) {
        setOtpVerified(true);
      } else {
        alert(json.message || "Invalid OTP");
        setOtp(["", "", "", ""]);
        otpRefs.current[0]?.focus();
      }
    } catch {
      alert("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!isStrongPassword) { alert("Password does not meet requirements"); return; }
    if (!passwordsMatch)   { alert("Passwords do not match"); return; }
    setLoading(true);
    try {
      const res  = await fetch(`${BASE}/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password: newPassword }),
      });
      const json = await res.json();
      if (json.success) {
        alert("Password reset successful!");
        navigate("/login");
      } else {
        alert(json.message || "Reset failed");
      }
    } catch {
      alert("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-signup-page">
      <div className="container">
        <div className="card">
          <Header title="Reset Password" />

          {/* Step 1 — Email */}
          <div className="input-wrapper">
            <input
              className="input"
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={otpSent}
            />
          </div>

          {!otpSent && (
            <button className="btn btn-primary" onClick={handleSendOtp} disabled={loading}>
              {loading ? "Sending..." : "Send OTP"}
            </button>
          )}

          {/* Step 2 — OTP */}
          {otpSent && !otpVerified && (
            <div className="otp-section">
              <p style={{ textAlign: "center", color: "#555", marginBottom: 12 }}>
                OTP sent to <strong>{email}</strong>
              </p>
              <div className="otp-inputs">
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

              <p className="otp-timer">
                {resendTimer > 0 ? `Resend OTP in ${resendTimer}s` : "You can resend OTP"}
              </p>

              <button className="btn btn-primary" onClick={handleVerifyOtp} disabled={loading}>
                {loading ? "Verifying..." : "Verify OTP"}
              </button>

              <button
                className="btn btn-secondary"
                onClick={handleSendOtp}
                disabled={resendTimer > 0 || loading}
              >
                Resend OTP
              </button>
            </div>
          )}

          {/* Step 3 — New Password */}
          {otpVerified && (
            <>
              <p style={{ textAlign: "center", color: "#2f8f83", fontWeight: 600 }}>
                ✓ OTP Verified
              </p>
              <div className="input-wrapper">
                <input
                  type="password"
                  className="input"
                  placeholder="New Password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>

              <div className="password-rules center">
                <span className={rules.length ? "valid" : "invalid"}>8 chars</span> |{" "}
                <span className={rules.upper  ? "valid" : "invalid"}>Uppercase</span> |{" "}
                <span className={rules.lower  ? "valid" : "invalid"}>Lowercase</span> |{" "}
                <span className={rules.number ? "valid" : "invalid"}>Number</span>
              </div>

              <div className="input-wrapper">
                <input
                  type="password"
                  className="input"
                  placeholder="Confirm Password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>

              {confirmPassword && !passwordsMatch && (
                <p className="password-error">Passwords do not match</p>
              )}

              <button
                className="btn btn-primary"
                onClick={handleResetPassword}
                disabled={!isStrongPassword || !passwordsMatch || loading}
              >
                {loading ? "Saving..." : "Save Password"}
              </button>
            </>
          )}

          <div className="back-login">
            <span>Back to</span>
            <button className="login-link" onClick={() => navigate("/login")}>
              Login
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
