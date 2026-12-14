const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const authRoutes = require('./routes/authRoutes');
const patientPublicRoutes = require('./routes/patientPublicRoutes');
const doctorRoutes = require('./routes/doctorRoutes');
const kpiRoutes = require('./routes/kpiRoutes');
const analysisRoutes = require('./routes/analysisRoutes');
const chartsRoutes = require('./routes/chartsRoutes');
const doctorDashboardRoutes = require('./routes/doctorDashboardRoutes');
const hodRoutes = require('./routes/hodRoutes');
const casesheetRoutes = require('./routes/casesheetRoutes');
const prescriptionRoutes = require('./routes/prescriptionRoutes');
const uploadRoutes = require('./routes/uploadRoutes');
const xrayRoutes = require('./routes/xrays');
const treatmentRoutes = require('./routes/treatmentRoutes');
const consultingRoutes = require('./routes/consultingRoutes');
const juniorRoutes = require('./routes/juniorRoutes');
const intermediateRoutes = require('./routes/intermediateRoutes');

const { protect, protectFile, roleCheck } = require('./middleware/authMiddleware');
const { UPLOAD_ROOT } = require('./services/uploadService');
const { isValidDateString, isPastDate, parseAppointmentTime } = require('./utils/timeUtils');
const { bookAppointment, getAppointmentsByPatient, cancelAppointment } = require('./controllers/patientPublicController');
const { invalidateCachePrefix } = require('./utils/cache');
const { formatDbError } = require('./utils/errorHelper');
const db = require('./config/db');

const app = express();

app.set('trust proxy', 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

const vercelOrigins = [
  process.env.VERCEL_URL && `https://${process.env.VERCEL_URL}`,
  process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`,
  process.env.VERCEL_BRANCH_URL && `https://${process.env.VERCEL_BRANCH_URL}`,
].filter(Boolean);

const allowedOrigins = Array.from(
  new Set([
    ...(process.env.ALLOWED_ORIGIN || 'http://localhost:3000')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
    ...vercelOrigins,
  ])
);

app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: '1mb' }));

// Rate limiting for auth / OTP / enumeration-sensitive endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.AUTH_RATE_LIMIT_MAX) || 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests, please try again later.' },
});

// Lightweight health check for load balancers & monitoring
app.get('/api/health', async (_req, res) => {
  try {
    await db.query('SELECT 1');
    res.json({
      success: true,
      status: 'ok',
      db: 'connected',
      pool: typeof db.getPoolStats === 'function' ? db.getPoolStats() : undefined,
      uptimeSeconds: Math.round(process.uptime()),
    });
  } catch (err) {
    res.status(503).json({ success: false, status: 'degraded', db: 'disconnected' });
  }
});

app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/patients/login', authLimiter);
app.use('/api/patients/forgot-password', authLimiter);
app.use('/api/patients/reset-password', authLimiter);
app.use('/api/patients/check-email', authLimiter);
app.use('/api/patients', patientPublicRoutes);

// Authenticated file serving — prevents unauthenticated access & SVG/HTML inline execution
const ALLOWED_UPLOAD_DIRS = new Set(['before', 'after', 'consent', 'xrays']);
app.get('/uploads/:sub/:filename', protectFile, async (req, res) => {
  const { sub, filename } = req.params;
  if (!ALLOWED_UPLOAD_DIRS.has(sub)) {
    return res.status(404).json({ success: false, message: 'File not found' });
  }
  const safeName = path.basename(filename);
  const fullPath = path.join(UPLOAD_ROOT, sub, safeName);
  try {
    await fs.promises.access(fullPath, fs.constants.R_OK);
  } catch (_) {
    return res.status(404).json({ success: false, message: 'File not found' });
  }
  const ext = path.extname(safeName).toLowerCase();
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (ext === '.svg' || ext === '.html' || ext === '.htm') {
    res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
  }
  res.sendFile(fullPath);
});

// Patient & staff appointment endpoints
app.post('/api/appointments/book-patient', protect, bookAppointment);
app.get('/api/appointments/patient/:patientId', protect, getAppointmentsByPatient);
app.put('/api/appointments/cancel/:id', protect, cancelAppointment);

// Reschedule: update existing appointment date/time inside a locked transaction
app.put('/api/appointments/:id/reschedule', protect, async (req, res) => {
  try {
    const { id } = req.params;
    const { appointment_date, appointment_time } = req.body;

    if (!appointment_date || !appointment_time) {
      return res.status(400).json({ success: false, message: 'appointment_date and appointment_time are required' });
    }
    if (!isValidDateString(appointment_date)) {
      return res.status(400).json({ success: false, message: 'Invalid appointment_date format. Use YYYY-MM-DD' });
    }
    if (isPastDate(appointment_date)) {
      return res.status(400).json({ success: false, message: 'Cannot reschedule an appointment to a past date' });
    }

    const dbTime = parseAppointmentTime(appointment_time);
    if (!dbTime) {
      return res.status(400).json({ success: false, message: 'Invalid appointment_time format' });
    }

    const outcome = await (typeof db.withTransaction === 'function'
      ? db.withTransaction.bind(db)
      : (fn) => fn(db))(async (conn) => {
      const [[appt]] = await conn.query(
        'SELECT id, patient_id, doctor_id, status FROM appointments WHERE id = ? FOR UPDATE',
        [id]
      );
      if (!appt) {
        return { status: 404, body: { success: false, message: 'Appointment not found' } };
      }
      if (!['doctor', 'hod'].includes(req.user.role) &&
          !(req.user.role === 'patient' && Number(appt.patient_id) === Number(req.user.patient_db_id))) {
        return { status: 403, body: { success: false, message: 'Access denied' } };
      }
      if (['Cancelled', 'Completed', 'No Show'].includes(appt.status)) {
        return { status: 400, body: { success: false, message: `Cannot reschedule a ${appt.status.toLowerCase()} appointment` } };
      }

      if (appt.doctor_id) {
        await conn.query('SELECT id FROM doctors WHERE id = ? FOR UPDATE', [appt.doctor_id]);
        const [[conflict]] = await conn.query(
          `SELECT id FROM appointments
           WHERE doctor_id = ? AND appointment_date = ? AND appointment_time = ?
             AND status NOT IN ('Cancelled', 'No Show') AND id != ?
           LIMIT 1 FOR UPDATE`,
          [appt.doctor_id, appointment_date, dbTime, id]
        );
        if (conflict) {
          return { status: 409, body: { success: false, message: 'Selected time slot is already booked' } };
        }
      }

      const [[patientConflict]] = await conn.query(
        `SELECT id FROM appointments
         WHERE patient_id = ? AND appointment_date = ? AND appointment_time = ?
           AND status NOT IN ('Cancelled', 'No Show') AND id != ?
         LIMIT 1 FOR UPDATE`,
        [appt.patient_id, appointment_date, dbTime, id]
      );
      if (patientConflict) {
        return { status: 409, body: { success: false, message: 'Patient already has an appointment at this date and time' } };
      }

      await conn.query(
        `UPDATE appointments SET appointment_date = ?, appointment_time = ?, status = 'Scheduled' WHERE id = ?`,
        [appointment_date, dbTime, id]
      );
      return { status: 200, body: { success: true, message: 'Appointment rescheduled successfully' } };
    });

    if (outcome.status === 200) {
      invalidateCachePrefix('charts:');
      invalidateCachePrefix('hod:reports');
    }
    return res.status(outcome.status).json(outcome.body);
  } catch (err) {
    console.error('reschedule error:', formatDbError(err));
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// Slot availability lookup (public booking calendar — returns times only, excludes Cancelled and No Show)
app.get('/api/appointments/by-date', async (req, res) => {
  try {
    const { date, doctor_id } = req.query;
    if (!isValidDateString(date)) {
      return res.status(400).json({ success: false, message: 'Valid date query parameter (YYYY-MM-DD) is required' });
    }
    let query = "SELECT appointment_time FROM appointments WHERE appointment_date = ? AND status NOT IN ('Cancelled', 'No Show')";
    const params = [date];
    if (doctor_id) { query += ' AND doctor_id = ?'; params.push(doctor_id); }
    const [rows] = await db.query(query, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('by-date error:', formatDbError(err));
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// Protected routes with strict RBAC
app.use('/api/doctors', protect, roleCheck('hod'), doctorRoutes);
app.use('/api/kpi', protect, roleCheck('hod'), kpiRoutes);
app.use('/api/analysis', protect, roleCheck('hod'), analysisRoutes);
app.use('/api/charts', protect, roleCheck('hod'), chartsRoutes);
app.use('/api/doctor', protect, roleCheck('doctor', 'hod'), doctorDashboardRoutes);
app.use('/api/hod', protect, roleCheck('hod'), hodRoutes);
app.use('/api/casesheets', protect, roleCheck('doctor', 'hod', 'junior_resident'), casesheetRoutes);
app.use('/api/prescriptions', protect, roleCheck('doctor', 'hod', 'junior_resident', 'intermediate_op'), prescriptionRoutes);
app.use('/api/upload', protect, roleCheck('doctor', 'hod', 'junior_resident'), uploadRoutes);
app.use('/api/xrays', protect, roleCheck('xray_technician', 'doctor', 'hod', 'junior_resident', 'intermediate_op'), xrayRoutes);
app.use('/api/treatment', protect, roleCheck('junior_resident', 'doctor', 'hod'), treatmentRoutes);
app.use('/api/consulting', consultingRoutes);
app.use('/api/junior', protect, roleCheck('junior_resident'), juniorRoutes);
app.use('/api/intermediate', protect, roleCheck('intermediate_op'), intermediateRoutes);

// Centralized error handler (prevents raw internal/DB error leakage)
app.use((err, _req, res, _next) => {
  console.error('Unhandled server error:', err);
  res.status(err.status || 500).json({ success: false, message: 'Internal server error' });
});

const PORT = process.env.PORT || 5000;
if (require.main === module) {
  const missingEnv = ['JWT_SECRET', 'DB_NAME', 'DB_USER'].filter((k) => !process.env[k]);
  if (missingEnv.length > 0) {
    console.error(`FATAL: Missing required environment variables: ${missingEnv.join(', ')}`);
    process.exit(1);
  }
  db.query('SELECT 1')
    .then(() => {
      console.log('MySQL connectivity verified');
      app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
      });
    })
    .catch((err) => {
      console.error('FATAL: MySQL connectivity check failed:', formatDbError(err));
      process.exit(1);
    });
}

module.exports = app;
