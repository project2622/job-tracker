const multer = require('multer');
const path   = require('path');

// Use memoryStorage so we can pipe buffers to Cloudinary
const storage = multer.memoryStorage();

const resumeFilter = (req, file, cb) => {
  const allowed = ['.pdf', '.doc', '.docx'];
  const ext = path.extname(file.originalname).toLowerCase();
  allowed.includes(ext) ? cb(null, true) : cb(new Error('Only PDF/DOC/DOCX files allowed.'), false);
};

const avatarFilter = (req, file, cb) => {
  const allowed = ['.png', '.jpg', '.jpeg', '.webp'];
  const ext = path.extname(file.originalname).toLowerCase();
  allowed.includes(ext) ? cb(null, true) : cb(new Error('Only PNG/JPG/JPEG/WEBP images allowed.'), false);
};

// Default upload (resume — used in application route)
const defaultUpload = multer({
  storage,
  fileFilter: resumeFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
});

// Avatar upload
defaultUpload.avatar = multer({
  storage,
  fileFilter: avatarFilter,
  limits: { fileSize: 3 * 1024 * 1024 }, // 3 MB
});

module.exports = defaultUpload;