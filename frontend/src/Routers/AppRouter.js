import React, { Suspense, lazy } from 'react'
import Home from '../Home/Home.js'
import Navbar from '../Componants/Navbar'
import Footer from '../Componants/Footer'
import MainBookAppoinments from '../Appoinment_booking/Main_BookAppoinments.js'
import Login from '../Login_Signup/Login.js'
import Signup from '../Login_Signup/Signup.js'
import ResetPassword from '../Login_Signup/ResetPassword.js'
import PersonalInfo from '../Login_Signup/PersonalInfo.js'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import XrayLogin from '../Xray_module/XrayLogin';
import ExistingUserApp from '../src-existing-user/App';

// Route-level code splitting for large role-specific dashboards (Issue 14)
const HodRouting = lazy(() => import('../Hod_dashboard/HodRouting.js'));
const DoctorRouting = lazy(() => import('../Doctor_dashboard/DoctorRouting'));
const XrayDashboard = lazy(() => import('../Xray_module/XrayDashboard'));
const JuniorRouting = lazy(() => import('../Junior_Resident/JuniorRouting'));
const IntermediateRouting = lazy(() => import('../Intermediate_Doctor/IntermediateRouting'));

class RouteErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '40px', textAlign: 'center' }}>
          <h3>Unable to load page</h3>
          <button type="button" onClick={() => window.location.reload()}>Reload</button>
        </div>
      );
    }
    return this.props.children;
  }
}

// Decode JWT payload with proper Base64URL normalization
const getTokenPayload = () => {
  const token = localStorage.getItem("authToken");
  if (!token) return null;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) {
      localStorage.clear();
      return null;
    }
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const payload = JSON.parse(atob(padded));
    // Check expiry (exp is in seconds)
    if (!payload.exp || payload.exp * 1000 < Date.now()) {
      localStorage.clear();
      return null;
    }
    return payload;
  } catch {
    localStorage.clear();
    return null;
  }
};

function AppRouter() {
  const isExistingUserPage = window.location.pathname.startsWith('/existing-user');
  const payload = getTokenPayload();
  // Derive role strictly from the verified JWT payload — never trust mutable localStorage.userRole
  const userRole = payload?.role || null;

  const isHod = userRole === "hod";
  const isDoctor = userRole === "doctor";
  const isPatient = userRole === "patient";
  const isXray = userRole === "xray_technician";
  const isJunior = userRole === "junior_resident";
  const isIntermediate = userRole === "intermediate_op";

  return (
    <BrowserRouter>
      {!isHod && !isDoctor && !isXray && !isJunior && !isIntermediate && !isExistingUserPage && <Navbar />}
      <RouteErrorBoundary>
        <Suspense fallback={<div style={{ padding: '40px', textAlign: 'center' }}>Loading...</div>}>
          <Routes>
            <Route
              path="/"
              element={
                isHod ? <Navigate to="/hod-dashboard" replace /> :
                isDoctor ? <Navigate to="/doctor-dashboard" replace /> :
                isXray ? <Navigate to="/xray-dashboard" replace /> :
                isJunior ? <Navigate to="/junior-dashboard" replace /> :
                isIntermediate ? <Navigate to="/intermediate-dashboard" replace /> :
                <Home />
              }
            />
            <Route path="/login" element={<Login />} />
            <Route path="/xray-login" element={<XrayLogin />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/personal-info" element={isPatient ? <PersonalInfo /> : <Navigate to="/login" />} />
            <Route path="/book-appointment" element={(isHod || isXray) ? <Navigate to="/" replace /> : <MainBookAppoinments />} />
            <Route path="/hod-dashboard/*" element={isHod ? <HodRouting /> : <Navigate to="/login" />} />
            <Route path="/doctor-dashboard/*" element={isDoctor ? <DoctorRouting /> : <Navigate to="/login" />} />
            <Route path="/xray-dashboard" element={isXray ? <XrayDashboard /> : <Navigate to="/login" replace />} />
            <Route path="/junior-dashboard/*" element={isJunior ? <JuniorRouting /> : <Navigate to="/login" replace />} />
            <Route path="/intermediate-dashboard/*" element={isIntermediate ? <IntermediateRouting /> : <Navigate to="/login" replace />} />
            <Route path="/existing-user/*" element={<ExistingUserApp />} />
          </Routes>
        </Suspense>
      </RouteErrorBoundary>
      {!isHod && !isDoctor && !isXray && !isJunior && !isIntermediate && !isExistingUserPage && <Footer />}
    </BrowserRouter>
  );
}

export default AppRouter;
