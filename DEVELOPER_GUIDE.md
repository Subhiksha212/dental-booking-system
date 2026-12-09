# Dental Booking System — Developer Guide

This document explains the full project structure, how the backend and frontend are connected, how authentication works, and how to add new modules. Read this before writing any code.

---

## Table of Contents
1. [Project Structure](#1-project-structure)
2. [Database Tables](#2-database-tables)
3. [How the Backend Works](#3-how-the-backend-works)
4. [How Authentication Works](#4-how-authentication-works)
5. [Frontend API Utility](#5-frontend-api-utility)
6. [All Routes Reference](#6-all-routes-reference)
7. [File Templates — How to Write New Code](#7-file-templates)
8. [How Frontend Connects to Backend](#8-how-frontend-connects-to-backend)
9. [Adding a New Module — Step by Step](#9-adding-a-new-module)

---

## 1. Project Structure

```
dental-booking-system/
├── backend/
│   ├── config/
│   │   └── db.js                  # MySQL connection pool
│   ├── controllers/               # Business logic (DB queries)
│   │   ├── authController.js      # Login
│   │   ├── doctorController.js    # Assign doctor CRUD
│   │   ├── kpiController.js       # HOD KPI cards
│   │   ├── chartsController.js    # HOD chart data
│   │   └── analysisController.js  # HOD doctor analysis
│   ├── middleware/
│   │   └── authMiddleware.js      # JWT protect + roleCheck
│   ├── routes/                    # URL definitions
│   │   ├── authRoutes.js
│   │   ├── doctorRoutes.js
│   │   ├── kpiRoutes.js
│   │   ├── chartsRoutes.js
│   │   └── analysisRoutes.js
│   ├── .env                       # DB credentials, JWT secret
│   └── server.js                  # Entry point — registers all routes
│
└── frontend/
    └── src/
        ├── utils/
        │   └── api.js             # Central fetch wrapper (attaches JWT)
        ├── Login_Signup/
        │   ├── Login.js           # Login page UI
        │   └── Main_login_signup.js  # loginUser() + legacy patient functions
        ├── Routers/
        │   └── AppRouter.js       # Root router — redirects by role
        ├── Hod_dashboard/
        │   ├── pages/             # HOD pages (HodHome, AssignDoctor, DoctorAnalysis)
        │   ├── Charts/            # HOD chart components
        │   └── HodRouting.js      # HOD sub-router
        └── Doctor_dashboard/
            ├── pages/             # Doctor pages
            ├── Appointments/      # Appointment sub-pages
            └── DoctorRouting.js   # Doctor sub-router
```

---

## 2. Database Tables

### `users`
Drives authentication. Every person who logs in has a row here.
| Column | Type | Notes |
|---|---|---|
| id | INT PK | Auto increment |
| email | VARCHAR | Unique, used for login |
| password | VARCHAR | bcrypt hashed |
| role | ENUM | `'doctor'`, `'hod'`, `'patient'` |
| is_active | BOOLEAN | Soft delete flag |

### `doctors`
Profile info for doctors and HOD. Always linked to a `users` row.
| Column | Notes |
|---|---|
| id | Doctor's profile ID |
| user_id | FK → users.id |
| emp_id | Auto-generated e.g. `SRMDH-0001` |
| name | Full name |
| phone_primary | Required |
| phone_secondary | Optional |
| designation | e.g. "Dr.", "Prof." |
| department_id | FK → departments.id |
| specialization | e.g. "Orthodontics" |
| role_title | Display only — e.g. "Senior Consultant" (NOT used for auth) |
| experience | e.g. "5+ Years" |
| is_active | Soft delete flag |

> **Important:** `role_title` in doctors table is just a display label. The actual auth role is in `users.role`.

### `patients`
| Column | Notes |
|---|---|
| id | Patient ID |
| user_id | FK → users.id (if patient has an account) |
| first_name, last_name | Name |
| phone | Contact |
| gender | |
| dob | Date of birth |
| door_no, street, city, state, postal_code, country | Address |

### `appointments`
| Column | Notes |
|---|---|
| id | |
| patient_id | FK → patients.id |
| doctor_id | FK → doctors.id |
| appointment_date | DATE |
| appointment_time | TIME |
| status | e.g. Scheduled, Completed, Cancelled |

### `case_sheets`
Created after a doctor sees a patient.
| Column | Notes |
|---|---|
| id | |
| patient_id | FK → patients.id |
| doctor_id | FK → doctors.id |
| appointment_id | FK → appointments.id |
| consultation_date | |
| chief_complaint | What the patient came for |
| type_of_case | CGHS, IP, MLC, etc. |
| referred_in | BOOLEAN |
| referred_out | BOOLEAN |
| status | `Waiting`, `Approved`, `Redo` |

### `departments`
| Column | Notes |
|---|---|
| id | |
| name | Department name |
| is_active | |

### `complaints` + `appointment_complaints`
Complaint types that can be linked to appointments.

### `patient_transfers` *(to be created)*
For doctor-to-doctor patient handover.
| Column | Notes |
|---|---|
| id | |
| appointment_id | Which appointment is being transferred |
| patient_id | |
| from_doctor_id | Doctor initiating transfer |
| to_doctor_id | Doctor receiving patient |
| reason | Why the transfer is happening |
| status | `Pending`, `Accepted`, `Rejected` |

---

## 3. How the Backend Works

### Request flow — every API call goes through this path:

```
Frontend (api.js)
    ↓  HTTP request with JWT in Authorization header
server.js
    ↓  matches route prefix e.g. /api/kpi
authMiddleware.js (protect)
    ↓  verifies JWT, attaches req.user = { user_id, role }
routes/kpiRoutes.js
    ↓  matches method + path, calls controller function
controllers/kpiController.js
    ↓  queries MySQL, builds response
Response JSON sent back to frontend
```

### server.js — entry point

Registers all routes. Every new module must be added here.

```js
// Public — no token needed
app.use('/api/auth', authRoutes);

// Protected — JWT required on every request
app.use('/api/doctors',  protect, doctorRoutes);
app.use('/api/kpi',      protect, kpiRoutes);
app.use('/api/analysis', protect, analysisRoutes);
app.use('/api/charts',   protect, chartsRoutes);
```

---

## 4. How Authentication Works

### Login flow (step by step)

```
1. User enters email + password on /login page
2. Login.js calls loginUser(email, password) from Main_login_signup.js
3. loginUser() calls api('/auth/login', { method: 'POST', body: ... })
4. Backend authController.js:
   - Finds user by email in users table
   - Compares password with bcrypt
   - Fetches profile info based on role (doctor_id, patient_id, etc.)
   - Signs a JWT token: { user_id, role } with 24h expiry
   - Returns { success, token, user }
5. Login.js stores in localStorage:
   - authToken    → the JWT
   - userRole     → 'doctor' / 'hod' / 'patient'
   - userId       → users.id
   - userName     → display name
   - doctorId     → doctors.id (if doctor/hod)
6. Redirects by role:
   - hod    → /hod-dashboard
   - doctor → /doctor-dashboard
   - patient → /personal-info
```

### How protected routes verify the token

`authMiddleware.js` runs before every protected route:

```js
const protect = (req, res, next) => {
  const token = req.headers['authorization']?.split(' ')[1]; // Bearer <token>
  if (!token) return res.status(401).json({ ... });

  const decoded = jwt.verify(token, process.env.JWT_SECRET);
  req.user = decoded; // { user_id, role } now available in all controllers
  next();
};
```

### Getting the logged-in doctor's DB record in a controller

The JWT gives you `req.user.user_id`. To get the doctor's `doctors.id`:

```js
const [[doctor]] = await db.query(
  'SELECT id FROM doctors WHERE user_id = ? AND is_active = TRUE',
  [req.user.user_id]
);
const doctorId = doctor.id;
```

---

## 5. Frontend API Utility

**File:** `frontend/src/utils/api.js`

Every API call in the frontend must go through this utility. Never use raw `fetch()` directly.

```js
const api = async (endpoint, options = {}) => {
  const token = localStorage.getItem('authToken');

  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const res = await fetch(`http://localhost:5000/api${endpoint}`, { ...options, headers });

  // Auto logout if token is expired (only when a token existed)
  if (res.status === 401 && token) {
    localStorage.clear();
    window.location.replace('/login');
    return;
  }

  return res.json();
};
```

### Usage examples

```js
import api from '../../utils/api';

// GET request
const json = await api('/kpi');

// POST request
const json = await api('/doctors', {
  method: 'POST',
  body: JSON.stringify({ name, email, password })
});

// PUT request
const json = await api(`/doctors/${id}`, {
  method: 'PUT',
  body: JSON.stringify({ name, email })
});

// DELETE request
const json = await api(`/doctors/${id}`, { method: 'DELETE' });
```

All responses follow this shape:
```json
{ "success": true, "data": { ... } }
{ "success": false, "message": "Something went wrong" }
```

---

## 6. All Routes Reference

### Auth (public — no token needed)
| Method | URL | What it does |
|---|---|---|
| POST | `/api/auth/login` | Login, returns JWT token |

### Doctors (HOD only)
| Method | URL | What it does |
|---|---|---|
| GET | `/api/doctors` | List all active doctors |
| GET | `/api/doctors/departments` | List departments for dropdown |
| POST | `/api/doctors` | Add new doctor (creates user + doctor row) |
| PUT | `/api/doctors/:id` | Update doctor info |
| DELETE | `/api/doctors/:id` | Soft delete doctor |

### KPI (HOD dashboard)
| Method | URL | What it does |
|---|---|---|
| GET | `/api/kpi` | All 13 KPI stat cards |

### Charts (HOD dashboard)
| Method | URL | What it does |
|---|---|---|
| GET | `/api/charts/patient-distribution` | New vs Old patients |
| GET | `/api/charts/gender` | Male / Female / Other |
| GET | `/api/charts/referral-status` | Referred In / Direct / Referred Out |
| GET | `/api/charts/patient-category` | CGHS / IP / MLC / etc. |
| GET | `/api/charts/monthly-patients` | Monthly bar chart data |
| GET | `/api/charts/treatment-type` | Treatment types |

### Analysis (HOD dashboard)
| Method | URL | What it does |
|---|---|---|
| GET | `/api/analysis/doctors` | Doctor dropdown list |
| GET | `/api/analysis/stats?doctor_id=&from_date=&to_date=` | Doctor stats with filters |
| GET | `/api/analysis/chart?doctor_id=&from_date=&to_date=` | Old vs New chart with filters |

---

## 7. File Templates

### server.js — adding a new module

```js
const newModuleRoutes = require('./routes/newModuleRoutes');

// Add inside server.js after other routes:
app.use('/api/new-module', protect, newModuleRoutes);
```

### Route file template

```js
// routes/newModuleRoutes.js
const express = require('express');
const router = express.Router();
const { getAll, getOne, create, update, remove } = require('../controllers/newModuleController');

router.get('/',     getAll);    // GET  /api/new-module
router.get('/:id',  getOne);    // GET  /api/new-module/:id
router.post('/',    create);    // POST /api/new-module
router.put('/:id',  update);    // PUT  /api/new-module/:id
router.delete('/:id', remove);  // DELETE /api/new-module/:id

module.exports = router;
```

### Controller file template

```js
// controllers/newModuleController.js
const db = require('../config/db');

const getAll = async (req, res) => {
  try {
    // req.user = { user_id, role }  ← available on all protected routes
    const [rows] = await db.query('SELECT * FROM some_table WHERE is_active = TRUE');
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const getOne = async (req, res) => {
  try {
    const { id } = req.params;
    const [[row]] = await db.query('SELECT * FROM some_table WHERE id = ?', [id]);
    if (!row) return res.status(404).json({ success: false, message: 'Not found' });
    res.json({ success: true, data: row });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const create = async (req, res) => {
  try {
    const { field1, field2 } = req.body;
    const [result] = await db.query(
      'INSERT INTO some_table (field1, field2) VALUES (?, ?)',
      [field1, field2]
    );
    res.status(201).json({ success: true, id: result.insertId });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const update = async (req, res) => {
  try {
    const { id } = req.params;
    const { field1, field2 } = req.body;
    await db.query(
      'UPDATE some_table SET field1=?, field2=? WHERE id=?',
      [field1, field2, id]
    );
    res.json({ success: true, message: 'Updated successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const remove = async (req, res) => {
  try {
    const { id } = req.params;
    await db.query('UPDATE some_table SET is_active = FALSE WHERE id = ?', [id]);
    res.json({ success: true, message: 'Deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { getAll, getOne, create, update, remove };
```

### Middleware — role restriction

Use `roleCheck` when a route should only be accessible by a specific role:

```js
const { protect, roleCheck } = require('../middleware/authMiddleware');

// Only HOD can access
app.use('/api/doctors', protect, roleCheck('hod'), doctorRoutes);

// Both doctor and HOD can access
app.use('/api/doctor', protect, roleCheck('doctor', 'hod'), doctorDashboardRoutes);
```

### Frontend page template (React)

```js
import { useEffect, useState } from 'react';
import api from '../../utils/api';

function MyPage() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api('/your-endpoint')
      .then((json) => {
        if (json.success) setData(json.data);
        setLoading(false);
      })
      .catch((err) => { console.error(err); setLoading(false); });
  }, []);

  const handleCreate = async () => {
    const json = await api('/your-endpoint', {
      method: 'POST',
      body: JSON.stringify({ field1: 'value' })
    });
    if (json.success) {
      // refresh or update state
    }
  };

  if (loading) return <p>Loading...</p>;

  return (
    <div>
      {data.map(item => <div key={item.id}>{item.name}</div>)}
    </div>
  );
}

export default MyPage;
```

---

## 8. How Frontend Connects to Backend

```
AppRouter.js
├── /login          → Login.js → calls api('/auth/login')
├── /hod-dashboard  → HodRouting.js
│   ├── /           → HodHome.js       → api('/kpi')
│   ├── /charts     → HodPortal.js     → api('/charts/...')
│   ├── /assign-doctor → AssignDoctor.js → api('/doctors')
│   └── /analysis   → DoctorAnalysis.js → api('/analysis/...')
└── /doctor-dashboard → DoctorRouting.js
    ├── /           → DoctorHome.js    → (to be connected)
    ├── /casesheets → CaseSheetManagement.js → (to be connected)
    ├── /appointments → MyAppointments.js → (to be connected)
    └── /performance  → MyPerformance.js → (to be connected)
```

---

## 9. Adding a New Module — Step by Step

Say you want to add a **Prescriptions** module:

**Step 1 — Create the DB table**
```sql
CREATE TABLE prescriptions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  patient_id INT NOT NULL,
  doctor_id INT NOT NULL,
  medicine TEXT,
  dosage VARCHAR(100),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (patient_id) REFERENCES patients(id),
  FOREIGN KEY (doctor_id) REFERENCES doctors(id)
);
```

**Step 2 — Create the controller**
`backend/controllers/prescriptionController.js`
Write your DB query functions (see template above).

**Step 3 — Create the route file**
`backend/routes/prescriptionRoutes.js`
Wire URL paths to controller functions (see template above).

**Step 4 — Register in server.js**
```js
const prescriptionRoutes = require('./routes/prescriptionRoutes');
app.use('/api/prescriptions', protect, prescriptionRoutes);
```

**Step 5 — Build the React page**
Use the frontend page template above. Always import and use `api` from `utils/api.js`.

**Step 6 — Add to the router**
Add your new page to either `HodRouting.js` or `DoctorRouting.js`.

---

## Environment Variables (.env)

```
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=yourpassword
DB_NAME=dental_db
JWT_SECRET=your_secret_key
PORT=5000
```

`JWT_SECRET` must be a long random string. Never commit `.env` to git.

---

## Key Rules to Follow

1. **Never use raw `fetch()` in frontend** — always use `api()` from `utils/api.js`
2. **Never hardcode `http://localhost:5000`** in frontend components
3. **Always use parameterized queries** in controllers — `db.query('SELECT * WHERE id = ?', [id])` — never string-concatenate user input into SQL
4. **Always return `{ success: true/false, data/message }`** from every controller
5. **Soft delete only** — never run `DELETE FROM table`. Set `is_active = FALSE` instead
6. **Passwords are always bcrypt hashed** — never store plain text
7. **All routes except `/api/auth/login` must have `protect` middleware**
