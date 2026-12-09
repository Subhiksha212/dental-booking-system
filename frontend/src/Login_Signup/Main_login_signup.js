import api, { API_ORIGIN, authHeaders } from "../utils/api";

const PATIENT_API = `${API_ORIGIN}/api/patients`;

// ── Staff login (doctor / hod) — JWT based ───────────────────────
export const loginUser = async (email, password) => {
  try {
    const json = await api("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    return json;
  } catch (err) {
    return { success: false, message: "Server error. Please try again." };
  }
};

// ── Patient register ──────────────────────────────────────────────
export const registerPatient = async (patientData) => {
  try {
    const response = await fetch(`${PATIENT_API}/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        first_name: patientData.firstName,
        last_name: patientData.lastName || "",
        phone: patientData.phone,
        email: patientData.email,
        password: patientData.password,
        gender: patientData.gender || "",
        dob: patientData.dob || null,
        door_no: patientData.door_no || "",
        street: patientData.street || "",
        city: patientData.city || "",
        state: patientData.state || "",
        postal_code: patientData.postal_code || "",
        country: patientData.country || "India",
        blood_group: patientData.blood_group || "",
        aadhaar_no: patientData.aadhaar_no || "",
        type: patientData.type || "OP",
        otpVerificationToken: patientData.otpVerificationToken || "",
      }),
    });
    const data = await response.json();
    if (!response.ok) return { success: false, error: data.message || "Failed to register" };
    return { success: true, patientId: data.patient_id, data };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// ── Patient login — email / patient_id / phone ────────────────────
export const loginPatient = async (login, password) => {
  try {
    const response = await fetch(`${PATIENT_API}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ login, password }),
    });
    const data = await response.json();
    if (!response.ok) return { success: false, message: data.message || "Invalid credentials" };
    return data;
  } catch (error) {
    return { success: false, message: error.message };
  }
};

// ── Get patient by SRMDH patient_id ──────────────────────────────
export const getPatientById = async (patientId) => {
  try {
    const response = await fetch(`${PATIENT_API}/by-patient-id/${patientId}`, {
      headers: authHeaders(),
    });
    const data = await response.json();
    if (!response.ok || !data.success) throw new Error(data.message || "Patient not found");
    return { success: true, patient: data };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// ── Update patient profile ────────────────────────────────────────
export const updatePatient = async (patientDbId, patientData) => {
  try {
    const response = await fetch(`${PATIENT_API}/${patientDbId}`, {
      method: "PATCH",
      headers: authHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify(patientData),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Failed to update");
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// ── Check if email already registered ────────────────────────────
export const checkEmailExists = async (email) => {
  try {
    const response = await fetch(`${PATIENT_API}/check-email`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const data = await response.json();
    return data.exists === true;
  } catch {
    return false;
  }
};
