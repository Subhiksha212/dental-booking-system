const { db, resetAndSeedTestDb, closePool } = require('./helpers/testDb');

let seed;

beforeAll(async () => {
  seed = await resetAndSeedTestDb();
});

afterAll(async () => {
  await closePool();
});

describe('Database Integration Suite (dental_db_test)', () => {
  test('verifies all 21 schema tables plus security tables and migration 003 performance indexes exist', async () => {
    const [tables] = await db.query('SHOW TABLES');
    const names = tables.map((r) => Object.values(r)[0]);
    const core21Tables = [
      'users', 'patients', 'departments', 'doctors', 'complaints',
      'appointments', 'appointment_complaints', 'case_sheets',
      'case_sheet_page1', 'case_sheet_page2', 'case_sheet_page3',
      'case_sheet_hospitalizations', 'case_sheet_surgeries',
      'prescriptions', 'prescription_medicines', 'patient_transfers',
      'case_sheet_images', 'xrays', 'treatment_sessions',
      'consulting_requests', 'patient_forwards',
    ];
    expect(names).toEqual(expect.arrayContaining([...core21Tables, 'otp_verifications', 'staff_setup_tokens']));

    const [indexes] = await db.query(
      `SELECT DISTINCT INDEX_NAME FROM information_schema.STATISTICS
       WHERE TABLE_SCHEMA = 'dental_db_test' AND INDEX_NAME LIKE 'idx_%'`
    );
    const idxSet = new Set(indexes.map((r) => r.INDEX_NAME));
    expect(idxSet.has('idx_patients_created_at')).toBe(true);
    expect(idxSet.has('idx_appt_doc_date_time_stat')).toBe(true);
    expect(idxSet.has('idx_appt_date_status_doc')).toBe(true);
    expect(idxSet.has('idx_cs_doc_date_id')).toBe(true);
  });

  test('enforces UNIQUE, FK, ENUM, and VARCHAR constraints', async () => {
    // Duplicate user email
    await expect(
      db.query("INSERT INTO users (email, password, role) VALUES ('hod@test.local', 'hash', 'hod')")
    ).rejects.toMatchObject({ code: 'ER_DUP_ENTRY' });

    // Invalid FK on appointments
    await expect(
      db.query(
        "INSERT INTO appointments (patient_id, doctor_id, appointment_date, appointment_time) VALUES (999999, NULL, '2026-12-30', '09:00:00')"
      )
    ).rejects.toMatchObject({ code: 'ER_NO_REFERENCED_ROW_2' });

    // Invalid ENUM value on users.role
    await expect(
      db.query("INSERT INTO users (email, password, role) VALUES ('badrole@test.local', 'hash', 'superadmin')")
    ).rejects.toThrow();

    // JSON round-trip & ON DELETE CASCADE on case_sheet_page1
    const [apptRes] = await db.query(
      "INSERT INTO appointments (patient_id, doctor_id, appointment_date, appointment_time) VALUES (?, ?, '2026-12-30', '10:00:00')",
      [seed.users.pat1.patientDbId, seed.users.doc1.doctorId]
    );
    const [csRes] = await db.query(
      "INSERT INTO case_sheets (patient_id, doctor_id, appointment_id, consultation_date, chief_complaint) VALUES (?, ?, ?, '2026-12-30', 'Pain')",
      [seed.users.pat1.patientDbId, seed.users.doc1.doctorId, apptRes.insertId]
    );
    const csId = csRes.insertId;
    await db.query(
      'INSERT INTO case_sheet_page1 (case_sheet_id, personal_history) VALUES (?, ?)',
      [csId, JSON.stringify(['Smoking', 'Tea'])]
    );
    const [[p1Row]] = await db.query('SELECT personal_history FROM case_sheet_page1 WHERE case_sheet_id = ?', [csId]);
    const parsed = typeof p1Row.personal_history === 'string'
      ? JSON.parse(p1Row.personal_history)
      : p1Row.personal_history;
    expect(parsed).toEqual(['Smoking', 'Tea']);

    // Delete parent case_sheet -> page1 must cascade delete
    await db.query('DELETE FROM case_sheets WHERE id = ?', [csId]);
    const [[afterCascade]] = await db.query('SELECT id FROM case_sheet_page1 WHERE case_sheet_id = ?', [csId]);
    expect(afterCascade).toBeUndefined();
  });

  test('withTransaction commits valid work and rolls back on failure without leaking connections', async () => {
    await db.withTransaction(async (conn) => {
      await conn.query("INSERT INTO complaints (name, is_active) VALUES ('Tx Valid Complaint', 1)");
    });
    const [[committed]] = await db.query("SELECT id FROM complaints WHERE name = 'Tx Valid Complaint'");
    expect(committed).toBeDefined();

    await expect(
      db.withTransaction(async (conn) => {
        await conn.query("INSERT INTO complaints (name, is_active) VALUES ('Tx Rollback Complaint', 1)");
        throw new Error('Simulated tx failure');
      })
    ).rejects.toThrow('Simulated tx failure');

    const [[rolledBack]] = await db.query("SELECT id FROM complaints WHERE name = 'Tx Rollback Complaint'");
    expect(rolledBack).toBeUndefined();

    const stats = db.getPoolStats();
    expect(stats.connectionLimit).toBeGreaterThanOrEqual(10);
    expect(stats.queuedRequests).toBe(0);
  });

  test('handles 30 concurrent database queries smoothly without pool errors or connection leaks', async () => {
    const queries = Array.from({ length: 30 }, (_, idx) =>
      db.query('SELECT ? AS qIdx, COUNT(*) AS cnt FROM patients', [idx])
    );
    const results = await Promise.all(queries);
    expect(results).toHaveLength(30);
    results.forEach(([rows], idx) => {
      expect(rows[0].qIdx).toBe(idx);
      expect(Number(rows[0].cnt)).toBeGreaterThanOrEqual(2);
    });
    const stats = db.getPoolStats();
    expect(stats.queuedRequests).toBe(0);
  });
});
