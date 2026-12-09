const multer = require('multer');
const path = require('path');
const { ALLOWED_RASTER_MIMES, subFolderPath, fileUrl } = require('../services/uploadService');

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, subFolderPath('xrays')),
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, unique + path.extname(file.originalname).toLowerCase());
  },
});

const fileFilter = (req, file, cb) => {
  if (ALLOWED_RASTER_MIMES.has(file.mimetype)) cb(null, true);
  else cb(new Error('Only JPEG, PNG, WebP, or GIF image files are allowed'), false);
};

const uploadXray = multer({ storage, fileFilter, limits: { fileSize: 10 * 1024 * 1024 } });

const getPublicUrl = (filename) => fileUrl('xrays', filename);

module.exports = { uploadXray, getPublicUrl };
