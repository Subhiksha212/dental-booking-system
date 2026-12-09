import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://127.0.0.1:5000';
const HOD_EMAIL = __ENV.HOD_EMAIL || 'hod@clinic.com';
const HOD_PASSWORD = __ENV.HOD_PASSWORD || 'Admin@123';
const DOCTOR_EMAIL = __ENV.DOCTOR_EMAIL || 'priya@srm.com';
const DOCTOR_PASSWORD = __ENV.DOCTOR_PASSWORD || 'doctor123';
const TEST_MODE = __ENV.K6_SCENARIO || 'baseline';

const scenariosMap = {
  health: {
    executor: 'constant-vus',
    vus: 2,
    duration: '16s',
  },
  baseline: {
    executor: 'constant-vus',
    vus: 10,
    duration: '1m',
  },
  load: {
    executor: 'ramping-vus',
    startVUs: 0,
    stages: [
      { duration: '2m', target: 50 },
      { duration: '2m', target: 100 },
      { duration: '2m', target: 200 },
      { duration: '2m', target: 300 },
      { duration: '2m', target: 400 },
      { duration: '5m', target: 500 },
      { duration: '10s', target: 0 },
    ],
  },
  stress: {
    executor: 'ramping-vus',
    startVUs: 0,
    stages: [
      { duration: '2m', target: 600 },
      { duration: '2m', target: 700 },
      { duration: '2m', target: 800 },
      { duration: '2m30s', target: 1000 },
      { duration: '10s', target: 0 },
    ],
  },
  spike: {
    executor: 'ramping-vus',
    startVUs: 20,
    stages: [
      { duration: '1m', target: 20 },
      { duration: '20s', target: 200 },
      { duration: '2m', target: 200 },
      { duration: '20s', target: 20 },
      { duration: '1m40s', target: 20 },
    ],
  },
  endurance: {
    executor: 'constant-vus',
    vus: 200,
    duration: '33m',
  },
};

export const options = {
  scenarios: {
    active_scenario: scenariosMap[TEST_MODE] || scenariosMap.baseline,
  },
  // Pure HTTP request duration thresholds (separate from iteration_duration sleep)
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: [
      TEST_MODE === 'baseline' || TEST_MODE === 'health'
        ? 'p(95)<200'
        : 'p(95)<2000',
    ],
  },
};

export function setup() {
  const hodRes = http.post(
    `${BASE_URL}/api/auth/login`,
    JSON.stringify({ email: HOD_EMAIL, password: HOD_PASSWORD }),
    { headers: { 'Content-Type': 'application/json' } }
  );
  const docRes = http.post(
    `${BASE_URL}/api/auth/login`,
    JSON.stringify({ email: DOCTOR_EMAIL, password: DOCTOR_PASSWORD }),
    { headers: { 'Content-Type': 'application/json' } }
  );

  return {
    hodToken: hodRes.json('token') || '',
    docToken: docRes.json('token') || '',
  };
}

export default function (data) {
  if (TEST_MODE === 'health') {
    const res = http.get(`${BASE_URL}/api/health`);
    check(res, { 'health status 200': (r) => r.status === 200 });
    sleep(0.5);
    return;
  }

  const hodHeaders = { Authorization: `Bearer ${data.hodToken}` };
  const docHeaders = { Authorization: `Bearer ${data.docToken}` };

  const responses = http.batch([
    ['GET', `${BASE_URL}/api/kpi`, null, { headers: hodHeaders }],
    ['GET', `${BASE_URL}/api/doctor/appointments?page=1&limit=20`, null, { headers: docHeaders }],
    ['GET', `${BASE_URL}/api/doctor/casesheets?page=1&limit=20`, null, { headers: docHeaders }],
    ['GET', `${BASE_URL}/api/appointments/by-date?date=2026-12-20`, null, {}],
  ]);

  responses.forEach((res) => {
    check(res, { 'status is 200': (r) => r.status === 200 });
  });

  sleep(0.5);
}
