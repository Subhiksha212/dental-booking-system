import React, { useState } from "react";
// import "./Main_login_signup";
import Login from "./Login";
import Signup from "./Signup";
import ResetPassword from "./ResetPassword";
import PersonalInfo from "./PersonalInfo";
import { loginPatient } from "./Main_login_signup";

export default function Login_Signup_Router() {
  const [view, setView] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [personal, setPersonal] = useState(null);
  const [signupData, setSignupData] = useState({});
  const [resetEmail, setResetEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");

  const handleLogin = async (e) => {
    e?.preventDefault();
    const result = await loginPatient(email, password);
    
    if (result.success) {
      localStorage.setItem("patientId", result.patientId.toString());
      setView("personal");
      setEmail("");
      setPassword("");
    } else {
      alert("Invalid credentials");
    }
  };

  return (
    <div className="container">
      <div className="card fade-in">

        {view === "login" && <Login email={email} setEmail={setEmail} password={password} setPassword={setPassword} handleLogin={handleLogin} setView={setView} />}
        {view === "signup" && <Signup signupData={signupData} setSignupData={setSignupData} setView={setView} />}
        {view === "reset" && <ResetPassword resetEmail={resetEmail} setResetEmail={setResetEmail} newPassword={newPassword} setNewPassword={setNewPassword} confirmNewPassword={confirmNewPassword} setConfirmNewPassword={setConfirmNewPassword} setView={setView} />}
        {view === "personal" && <PersonalInfo personal={personal} setPersonal={setPersonal} />}

      </div>
    </div>
  );
}