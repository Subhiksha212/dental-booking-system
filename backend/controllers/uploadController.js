const db = require('../config/db');
const { fileUrl, deleteFile } = require('../services/uploadService');
const { ensureCasesheetAccess } = require('../utils/ownership');

// POST /api/upload/images/:casesheetId?type=before|after
const uploadImage = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded' });

    const { casesheetId } = req.params;
    if (!(await ensureCasesheetAccess(req, res, casesheetId))) {
      deleteFile(req.file.path);
      return;
    }
    const type = req.query.type === 'after' ? 'after' : 'before';

    const [[{ count }]] = await db.query(
      'SELECT COUNT(*) AS count FROM case_sheet_images WHERE case_sheet_id = ? AND image_type = ?',
      [casesheetId, type]
    );
    if (Number(count) >= 5) {
      deleteFile(req.file.path);
      return res.status(400).json({ success: false, message: `Maximum 5 ${type} images allowed` });
    }

    const url = fileUrl(type, req.file.filename);

    const [result] = await db.query(
      'INSERT INTO case_sheet_images (case_sheet_id, image_type, file_name, file_path, sort_order) VALUES (?,?,?,?,?)',
      [casesheetId, type, req.file.originalname, req.file.path, Number(count)]
    );

    res.json({
      success: true,
      image: { id: result.insertId, image_type: type, file_name: req.file.originalname, file_path: req.file.path, url },
    });
  } catch (err) {
    console.error('uploadController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// DELETE /api/upload/images/:imageId
const deleteImage = async (req, res) => {
  try {
    const { imageId } = req.params;
    const [[img]] = await db.query('SELECT * FROM case_sheet_images WHERE id = ?', [imageId]);
    if (!img) return res.status(404).json({ success: false, message: 'Image not found' });
    if (!(await ensureCasesheetAccess(req, res, img.case_sheet_id))) return;

    deleteFile(img.file_path);
    await db.query('DELETE FROM case_sheet_images WHERE id = ?', [imageId]);

    res.json({ success: true });
  } catch (err) {
    console.error('uploadController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// POST /api/upload/consent/:casesheetId
const uploadConsent = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded' });

    const { casesheetId } = req.params;
    if (!(await ensureCasesheetAccess(req, res, casesheetId))) {
      deleteFile(req.file.path);
      return;
    }

    // Delete previous consent file from disk if one exists
    const [[existing]] = await db.query(
      'SELECT consent_file_path FROM case_sheet_page1 WHERE case_sheet_id = ?',
      [casesheetId]
    );
    if (existing?.consent_file_path) deleteFile(existing.consent_file_path);

    const url = fileUrl('consent', req.file.filename);

    await db.query(
      `INSERT INTO case_sheet_page1 (case_sheet_id, consent_file_name, consent_file_path)
       VALUES (?,?,?)
       ON DUPLICATE KEY UPDATE consent_file_name=VALUES(consent_file_name), consent_file_path=VALUES(consent_file_path)`,
      [casesheetId, req.file.originalname, req.file.path]
    );

    res.json({ success: true, consent: { fileName: req.file.originalname, url } });
  } catch (err) {
    console.error('uploadController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// DELETE /api/upload/consent/:casesheetId
const deleteConsent = async (req, res) => {
  try {
    const { casesheetId } = req.params;
    if (!(await ensureCasesheetAccess(req, res, casesheetId))) return;
    const [[existing]] = await db.query(
      'SELECT consent_file_path FROM case_sheet_page1 WHERE case_sheet_id = ?',
      [casesheetId]
    );
    if (existing?.consent_file_path) deleteFile(existing.consent_file_path);

    await db.query(
      'UPDATE case_sheet_page1 SET consent_file_name=NULL, consent_file_path=NULL WHERE case_sheet_id=?',
      [casesheetId]
    );

    res.json({ success: true });
  } catch (err) {
    console.error('uploadController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

module.exports = { uploadImage, deleteImage, uploadConsent, deleteConsent };
