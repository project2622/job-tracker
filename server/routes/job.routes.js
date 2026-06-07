const express = require('express');
const router  = express.Router();
const protect = require('../middleware/protect');
const role    = require('../middleware/roleCheck');
const {
  createJob, getMyJobs, getAllJobs, getJobById, updateJob, deleteJob, atsMatchJobs
} = require('../controllers/job.controller');

router.get('/',           protect, getAllJobs);
router.get('/mine',       protect, role('client'), getMyJobs);
router.get('/ats-match',  protect, role('user'),   atsMatchJobs);   // renamed from /ai-match
router.get('/:id',        protect, getJobById);
router.post('/',          protect, role('client'), createJob);
router.patch('/:id',      protect, role('client'), updateJob);
router.delete('/:id',     protect, role('client'), deleteJob);

module.exports = router;
