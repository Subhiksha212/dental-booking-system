// Single source of truth for the backend's address. Set REACT_APP_API_BASE_URL
// in the deployed environment (e.g. Vercel) to your Render backend's URL —
// everywhere else in the app imports API_ORIGIN from here instead of
// hardcoding localhost. Falls back to localhost for local development.
const DEFAULT_API_ORIGIN =
  typeof window !== "undefined" &&
  window.location &&
  window.location.hostname !== "localhost" &&
  window.location.hostname !== "127.0.0.1"
    ? ""
    : "http://localhost:5000";

export const API_ORIGIN = process.env.REACT_APP_API_BASE_URL || DEFAULT_API_ORIGIN;
const BASE_URL = `${API_ORIGIN}/api`;

const getToken = () => localStorage.getItem("authToken");

export const authHeaders = (extra = {}) => {
  const token = getToken();
  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extra,
  };
};

export const withAuthToken = (pathOrUrl) => {
  if (!pathOrUrl) return pathOrUrl;
  const token = getToken();
  if (!token) return pathOrUrl;
  const sep = pathOrUrl.includes("?") ? "&" : "?";
  return `${pathOrUrl}${sep}token=${encodeURIComponent(token)}`;
};

export const sanitizeSpreadsheetCell = (val) => {
  if (typeof val === "string" && /^[=+\-@\t\r]/.test(val)) {
    return `'${val}`;
  }
  return val;
};

export const sanitizeSpreadsheetRows = (rows) =>
  rows.map((row) =>
    Object.fromEntries(
      Object.entries(row).map(([k, v]) => [k, sanitizeSpreadsheetCell(v)])
    )
  );

// Fetch wrapper that automatically attaches JWT token to every request
const api = async (endpoint, options = {}) => {
  const token = getToken();

  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const res = await fetch(`${BASE_URL}${endpoint}`, { ...options, headers });

  // Auto-logout only if a token existed but was rejected (expired/invalid)
  if (res.status === 401 && token) {
    localStorage.clear();
    window.location.replace("/login");
    return;
  }

  return res.json();
};

export default api;
