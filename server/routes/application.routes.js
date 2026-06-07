const express = require('express');
const router  = express.Router();
const protect = require('../middleware/protect');
const role    = require('../middleware/roleCheck');
const upload  = require('../middleware/upload');
const {
  applyToJob, getMyApplications, getJobApplications, updateStatus, atsScore
} = require('../controllers/application.controller');

router.post('/',            protect, role('user'),   upload.single('resume'), applyToJob);
router.get('/mine',         protect, role('user'),   getMyApplications);
router.get('/job/:jobId',   protect, role('client'), getJobApplications);
router.patch('/:id/status', protect, role('client'), updateStatus);
router.post('/:id/score',   protect, role('client'), atsScore);   // renamed from /analyze

module.exports = router;
