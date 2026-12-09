const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const {
  ALLOWED_RASTER_MIMES,
  subFolderPath,
  deleteFile,
  hasValidMagicBytes,
} = require('../services/uploadService');
const ctrl = require('../controllers/uploadController');

const imageStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const type = req.query.type === 'after' ? 'after' : 'before';
    cb(null, subFolderPath(type));
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${req.params.casesheetId}-${Date.now()}${ext}`);
  },
});

const consentStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, subFolderPath('consent')),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${req.params.casesheetId}-consent-${Date.now()}${ext}`);
  },
});

const uploadImageMw = multer({
  storage: imageStorage,
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_RASTER_MIMES.has(file.mimetype)) {
      return cb(new Error('Only JPEG, PNG, WebP, or GIF images are allowed'));
    }
    cb(null, true);
  },
  limits: { fileSize: 10 * 1024 * 1024 },
}).single('image');

const uploadConsentMw = multer({
  storage: consentStorage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype !== 'application/pdf') return cb(new Error('PDF files only'));
    cb(null, true);
  },
  limits: { fileSize: 20 * 1024 * 1024 },
}).single('consent');

const wrap = (multerFn, kind, handler) => (req, res) => {
  multerFn(req, res, (err) => {
    if (err) return res.status(400).json({ success: false, message: err.message });
    if (req.file && !hasValidMagicBytes(req.file.path, kind)) {
      deleteFile(req.file.path);
      return res.status(400).json({ success: false, message: `Invalid ${kind} file content` });
    }
    handler(req, res);
  });
};

router.post('/images/:casesheetId', wrap(uploadImageMw, 'image', ctrl.uploadImage));
router.delete('/images/:imageId', ctrl.deleteImage);
router.post('/consent/:casesheetId', wrap(uploadConsentMw, 'pdf', ctrl.uploadConsent));
router.delete('/consent/:casesheetId', ctrl.deleteConsent);

module.exports = router;
