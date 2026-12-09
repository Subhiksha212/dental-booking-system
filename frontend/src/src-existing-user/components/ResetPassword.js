import React, { useState, useEffect } from "react";
import "./ResetPassword.css";
import logo from "../assets/logo2.png";
import { API_ORIGIN } from "../../utils/api";

export default function ResetPassword({ resetEmail, setResetEmail, newPassword, setNewPassword, confirmNewPassword, setConfirmNewPassword, setView }) {
  const [step, setStep] = useState(1); // 1=email, 2=otp+password
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [otpVerified, setOtpVerified] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [timer, setTimer] = useState(0);

  useEffect(() => {
    if (timer <= 0) return;
    const t = setInterval(() => setTimer(p => p - 1), 1000);
    return () => clearInterval(t);
  }, [timer]);

  const handleSendOtp = async () => {
    if (!resetEmail) { setError("Please enter your email"); return; }
    setError(""); setLoading(true);
    try {
      const res = await fetch(`${API_ORIGIN}/api/patients/forgot-password`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: resetEmail }),
      });
      const data = await res.json();
      if (!data.success) { setError(data.message || "Failed to send OTP"); return; }
      setSuccess("OTP sent to your email"); setStep(2); setTimer(60);
    } catch { setError("Network error"); }
    finally { setLoading(false); }
  };

  const handleOtpChange = (value, index) => {
    if (!/^\d?$/.test(value)) return;
    const newOtp = [...otp]; newOtp[index] = value; setOtp(newOtp);
    if (value && index < 5) document.getElementById(`rotp-${index + 1}`)?.focus();
  };

  const handleOtpKeyDown = (e, index) => {
    if (e.key === "Backspace" && !otp[index] && index > 0)
      document.getElementById(`rotp-${index - 1}`)?.focus();
  };

  const handleResetPassword = async () => {
    if (otp.join("").length < 6) { setError("Please enter the 6-digit OTP"); return; }
    if (!newPassword || newPassword.length < 8) { setError("Password must be at least 8 characters"); return; }
    if (newPassword !== confirmNewPassword) { setError("Passwords do not match"); return; }
    setError(""); setLoading(true);
    try {
      const res = await fetch(`${API_ORIGIN}/api/patients/reset-password`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: resetEmail, otp: otp.join(""), newPassword }),
      });
      const data = await res.json();
      if (!data.success) { setError(data.message || "Reset failed"); return; }
      setSuccess("Password reset successfully!"); setOtpVerified(true);
      setTimeout(() => setView("login"), 2000);
    } catch { setError("Network error"); }
    finally { setLoading(false); }
  };

  return (
    <div className="reset-container">
      <div className="reset-card">
        <img src={logo} alt="logo" className="reset-logo" />
        <h2>Reset Password</h2>

        {error && <p style={{ color:"#e53935", fontSize:"13px", marginBottom:"8px" }}>{error}</p>}
        {success && <p style={{ color:"#4caf93", fontSize:"13px", marginBottom:"8px" }}>{success}</p>}

        <input className="reset-input" placeholder="Enter your registered email"
          value={resetEmail} onChange={(e) => setResetEmail(e.target.value)} disabled={step === 2} />

        {step === 1 && (
          <button className="reset-btn primary" onClick={handleSendOtp} disabled={loading}>
            {loading ? "Sending..." : "Send OTP to Email"}
          </button>
        )}

        {step === 2 && (
          <>
            <p style={{fontSize:"13px",color:"#475569",marginTop:"12px"}}>Enter the 6-digit OTP sent to your email</p>
            <div className="otp-box-container">
              {otp.map((digit, i) => (
                <input key={i} id={`rotp-${i}`} value={digit} maxLength="1"
                  className={`otp-box ${otpVerified ? "otp-success" : ""}`}
                  disabled={otpVerified}
                  onChange={(e) => handleOtpChange(e.target.value, i)}
                  onKeyDown={(e) => handleOtpKeyDown(e, i)} />
              ))}
            </div>

            {timer > 0 ? (
              <p style={{fontSize:"13px",color:"#64748b"}}>Resend OTP in {timer}s</p>
            ) : (
              <button className="reset-btn secondary" onClick={handleSendOtp} disabled={loading}>Resend OTP</button>
            )}

            {!otpVerified && (
              <>
                <input type="password" className="reset-input" placeholder="New Password (min 8 chars)"
                  value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
                <input type="password" className="reset-input" placeholder="Confirm New Password"
                  value={confirmNewPassword} onChange={(e) => setConfirmNewPassword(e.target.value)} />
                <button className="reset-btn primary" onClick={handleResetPassword} disabled={loading}>
                  {loading ? "Resetting..." : "Reset Password"}
                </button>
              </>
            )}
          </>
        )}

        <p className="back">Back to <span onClick={() => setView("login")}>Login</span></p>
      </div>
    </div>
  );
}
