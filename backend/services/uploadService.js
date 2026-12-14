const path = require('path');
const fs = require('fs');

// ── Storage root ──────────────────────────────────────────────────────────────
// To switch to S3/cloud: replace saveFile, deleteFile, and fileUrl below with
// SDK equivalents. Everything else (routes, controller) stays the same.

const os = require('os');

// On serverless platforms (e.g. Vercel), the code bundle directory is read-only;
// use a writable temporary directory unless UPLOAD_ROOT is explicitly configured.
const UPLOAD_ROOT = process.env.UPLOAD_ROOT
  ? path.resolve(process.env.UPLOAD_ROOT)
  : process.env.VERCEL
    ? path.join(os.tmpdir(), 'uploads')
    : path.join(__dirname, '..', 'uploads');
const ALLOWED_RASTER_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

const ensureDir = (dir) => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
};

// Returns the absolute directory path for a sub-folder, creating it if needed
const subFolderPath = (sub) => {
  const dir = path.join(UPLOAD_ROOT, sub);
  ensureDir(dir);
  return dir;
};

// Build the URL path for a stored file (prefixes optional PUBLIC_BASE_URL for multi-origin deployments)
const fileUrl = (sub, storedName) => {
  const base = (process.env.PUBLIC_BASE_URL || process.env.PUBLIC_API_URL || '')
    .trim()
    .replace(/\/+$/, '');
  const relPath = `/uploads/${sub}/${storedName}`;
  return base ? `${base}${relPath}` : relPath;
};

// Delete a file by its absolute path — silent on missing file
const deleteFile = (absolutePath) => {
  try {
    if (fs.existsSync(absolutePath)) fs.unlinkSync(absolutePath);
  } catch (e) {
    console.error('uploadService.deleteFile:', e.message);
  }
};

// Verify magic bytes of uploaded files so renamed SVG/HTML/executables are rejected
const hasValidMagicBytes = (filePath, kind) => {
  try {
    const fd = fs.openSync(filePath, 'r');
    const buf = Buffer.alloc(12);
    const bytesRead = fs.readSync(fd, buf, 0, 12, 0);
    fs.closeSync(fd);
    if (bytesRead < 4) return false;

    if (kind === 'pdf') {
      return buf.subarray(0, 5).toString('ascii') === '%PDF-';
    }
    if (kind === 'image') {
      const isJpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
      const isPng = buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
      const isGif = buf.subarray(0, 4).toString('ascii') === 'GIF8';
      const isWebp =
        bytesRead >= 12 &&
        buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buf.subarray(8, 12).toString('ascii') === 'WEBP';
      return isJpeg || isPng || isGif || isWebp;
    }
    return false;
  } catch {
    return false;
  }
};

module.exports = { UPLOAD_ROOT, ALLOWED_RASTER_MIMES, subFolderPath, fileUrl, deleteFile, hasValidMagicBytes };
