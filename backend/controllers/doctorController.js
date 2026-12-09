const db = require('../config/db');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const mailer = require('../utils/mailer');
const { formatDbError } = require('../utils/errorHelper');
const { invalidateCachePrefix } = require('../utils/cache');

// Login/portal-access roles this form is allowed to assign.
const ASSIGNABLE_ROLES = ['doctor', 'hod', 'junior_resident', 'intermediate_op'];

// GET all doctors with department name and email
const getAllDoctors = async (_req, res) => {
  try {
    const [doctors] = await db.query(`
      SELECT d.id, d.emp_id, d.name, d.phone_primary, d.phone_secondary,
             d.designation, d.specialization, d.role_title,
             d.profile_image, d.experience, d.department_id, d.created_at,
             dep.name AS department,
             u.email, u.role AS loginRole
      FROM doctors d
      LEFT JOIN departments dep ON d.department_id = dep.id
      LEFT JOIN users u ON d.user_id = u.id
      WHERE d.is_active = TRUE
      ORDER BY d.created_at DESC
    `);
    res.json({ success: true, data: doctors });
  } catch (err) {
    console.error('doctorController error:', formatDbError(err));
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// GET all departments for dropdown
const getDepartments = async (_req, res) => {
  try {
    const [departments] = await db.query(
      'SELECT id, name FROM departments WHERE is_active = TRUE ORDER BY name'
    );
    res.json({ success: true, data: departments });
  } catch (err) {
    console.error('doctorController error:', formatDbError(err));
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// POST add new doctor (provisions cryptographically secure password-setup token; never exposes credentials)
const addDoctor = async (req, res) => {
  const {
    emp_id,
    name, email,
    phone_primary, phone_secondary,
    designation, department_id, custom_department,
    specialization, role_title, experience, role
  } = req.body;

  if (!emp_id || !String(emp_id).trim() || !name || !String(name).trim() ||
      !email || !String(email).trim() || !phone_primary || !String(phone_primary).trim()) {
    return res.status(400).json({ success: false, message: 'Emp ID, name, email and primary phone are required' });
  }

  const loginRole = role || 'doctor';
  if (!ASSIGNABLE_ROLES.includes(loginRole)) {
    return res.status(400).json({ success: false, message: 'Invalid role' });
  }

  // Random placeholder hash prevents login until staff configures their own password via setup token
  const unusableSecret = crypto.randomBytes(24).toString('hex');
  const setupToken = crypto.randomBytes(32).toString('hex');
  const setupTokenHash = crypto.createHash('sha256').update(setupToken).digest('hex');

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    // Check emp_id uniqueness
    const [[empTaken]] = await conn.query('SELECT id FROM doctors WHERE emp_id = ?', [String(emp_id).trim()]);
    if (empTaken) {
      await conn.rollback();
      return res.status(400).json({ success: false, message: 'Emp ID already exists' });
    }

    // Check email uniqueness
    const [[existing]] = await conn.query('SELECT id FROM users WHERE email = ?', [String(email).trim()]);
    if (existing) {
      await conn.rollback();
      return res.status(400).json({ success: false, message: 'Email already exists' });
    }

    let finalDepartmentId = department_id || null;
    if (custom_department && String(custom_department).trim()) {
      const [depResult] = await conn.query(
        'INSERT INTO departments (name, is_active) VALUES (?, TRUE) ON DUPLICATE KEY UPDATE id=LAST_INSERT_ID(id)',
        [String(custom_department).trim()]
      );
      finalDepartmentId = depResult.insertId;
    } else if (finalDepartmentId !== null) {
      const [[depExists]] = await conn.query(
        'SELECT id FROM departments WHERE id = ? AND is_active = TRUE',
        [finalDepartmentId]
      );
      if (!depExists) {
        await conn.rollback();
        return res.status(400).json({ success: false, message: 'Invalid department_id' });
      }
    }

    const hashedPassword = await bcrypt.hash(unusableSecret, 10);

    const [userResult] = await conn.query(
      'INSERT INTO users (email, password, role) VALUES (?, ?, ?)',
      [String(email).trim(), hashedPassword, loginRole]
    );
    const userId = userResult.insertId;

    await conn.query(
      `INSERT INTO doctors
        (user_id, emp_id, name, phone_primary, phone_secondary, designation, department_id, specialization, role_title, experience)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        String(emp_id).trim(),
        String(name).trim(),
        String(phone_primary).trim(),
        phone_secondary || null,
        designation || null,
        finalDepartmentId || null,
        specialization || null,
        role_title || null,
        experience || null,
      ]
    );

    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await conn.query(
      `INSERT INTO staff_setup_tokens (user_id, token_hash, expires_at, used) VALUES (?, ?, ?, 0)`,
      [userId, setupTokenHash, expiresAt]
    );

    await conn.commit();

    invalidateCachePrefix('kpi:');
    invalidateCachePrefix('analysis:');
    invalidateCachePrefix('doctor_id_by_user:');

    // Optionally dispatch setup link when SMTP is configured; never fail doctor creation if SMTP is offline
    if (typeof mailer.isSmtpConfigured === 'function' && mailer.isSmtpConfigured()) {
      const appOrigin = (process.env.ALLOWED_ORIGIN || 'http://localhost:3000').split(',')[0].trim();
      const setupUrl = `${appOrigin}/setup-password?token=${setupToken}`;
      mailer.sendMail(
        String(email).trim(),
        'Complete Your Staff Account Setup – SRM Dental Clinic',
        `<p>Hello ${String(name).trim()},</p><p>Your staff account (${String(emp_id).trim()}) has been created. Use the link below within 24 hours to set your password:</p><p><a href="${setupUrl}">${setupUrl}</a></p>`
      ).catch(() => {});
    }

    res.status(201).json({
      success: true,
      message: 'Doctor added successfully',
      emp_id: String(emp_id).trim(),
      setupRequired: true,
    });
  } catch (err) {
    try { await conn.rollback(); } catch (_) {}
    console.error('addDoctor error:', formatDbError(err));
    res.status(500).json({ success: false, message: 'Internal server error' });
  } finally {
    conn.release();
  }
};

// PUT update doctor
const updateDoctor = async (req, res) => {
  const { id } = req.params;
  const {
    emp_id,
    name, email,
    phone_primary, phone_secondary,
    designation, department_id, custom_department,
    specialization, role_title, experience, role
  } = req.body;

  if (role && !ASSIGNABLE_ROLES.includes(role)) {
    return res.status(400).json({ success: false, message: 'Invalid role' });
  }

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const [[doctor]] = await conn.query(
      'SELECT user_id, emp_id, name, phone_primary FROM doctors WHERE id = ? AND is_active = TRUE',
      [id]
    );
    if (!doctor) {
      await conn.rollback();
      return res.status(404).json({ success: false, message: 'Doctor not found' });
    }

    if (emp_id) {
      const [[empTaken]] = await conn.query(
        'SELECT id FROM doctors WHERE emp_id = ? AND id != ?',
        [String(emp_id).trim(), id]
      );
      if (empTaken) {
        await conn.rollback();
        return res.status(400).json({ success: false, message: 'Emp ID already exists' });
      }
    }

    let finalDepartmentId = department_id || null;
    if (custom_department && String(custom_department).trim()) {
      const [depResult] = await conn.query(
        'INSERT INTO departments (name, is_active) VALUES (?, TRUE) ON DUPLICATE KEY UPDATE id=LAST_INSERT_ID(id)',
        [String(custom_department).trim()]
      );
      finalDepartmentId = depResult.insertId;
    } else if (finalDepartmentId !== null) {
      const [[depExists]] = await conn.query(
        'SELECT id FROM departments WHERE id = ? AND is_active = TRUE',
        [finalDepartmentId]
      );
      if (!depExists) {
        await conn.rollback();
        return res.status(400).json({ success: false, message: 'Invalid department_id' });
      }
    }

    await conn.query(
      `UPDATE doctors
       SET emp_id=?, name=?, phone_primary=?, phone_secondary=?, designation=?,
           department_id=?, specialization=?, role_title=?, experience=?
       WHERE id=?`,
      [
        emp_id ? String(emp_id).trim() : doctor.emp_id,
        name ? String(name).trim() : doctor.name,
        phone_primary ? String(phone_primary).trim() : doctor.phone_primary,
        phone_secondary || null,
        designation || null,
        finalDepartmentId || null,
        specialization || null,
        role_title || null,
        experience || null,
        id,
      ]
    );

    if (email) {
      await conn.query('UPDATE users SET email=? WHERE id=?', [String(email).trim(), doctor.user_id]);
    }
    if (role) {
      await conn.query('UPDATE users SET role=? WHERE id=?', [role, doctor.user_id]);
    }

    await conn.commit();
    invalidateCachePrefix('kpi:');
    invalidateCachePrefix('analysis:');
    invalidateCachePrefix('doctor_id_by_user:');
    res.json({ success: true, message: 'Doctor updated successfully' });
  } catch (err) {
    try { await conn.rollback(); } catch (_) {}
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ success: false, message: 'Email already exists' });
    }
    console.error('updateDoctor error:', formatDbError(err));
    res.status(500).json({ success: false, message: 'Internal server error' });
  } finally {
    conn.release();
  }
};

// DELETE soft delete doctor
const deleteDoctor = async (req, res) => {
  const { id } = req.params;

  try {
    const [[doctor]] = await db.query('SELECT user_id FROM doctors WHERE id = ? AND is_active = TRUE', [id]);
    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found' });
    }

    await db.query('UPDATE doctors SET is_active = FALSE WHERE id = ?', [id]);
    await db.query('UPDATE users SET is_active = FALSE WHERE id = ?', [doctor.user_id]);
    invalidateCachePrefix('kpi:');
    invalidateCachePrefix('analysis:');
    invalidateCachePrefix('doctor_id_by_user:');

    res.json({ success: true, message: 'Doctor deleted successfully' });
  } catch (err) {
    console.error('doctorController error:', formatDbError(err));
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

module.exports = { getAllDoctors, getDepartments, addDoctor, updateDoctor, deleteDoctor };
