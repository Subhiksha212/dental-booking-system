export const PATIENT_MANAGEMENT_BASE = '/hod-dashboard/patient-management';

export const patientManagementPath = (path = '') => {
  if (!path) {
    return PATIENT_MANAGEMENT_BASE;
  }

  return `${PATIENT_MANAGEMENT_BASE}/${String(path).replace(/^\/+/, '')}`;
};
