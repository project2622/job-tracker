const express    = require('express');
const router     = express.Router();
const protect    = require('../middleware/protect');
const adminCheck = require('../middleware/adminCheck');
const {
  getStats, getUsers, toggleSuspend, deleteUser, getApplicationAnalytics,
} = require('../controllers/admin.controller');

router.use(protect, adminCheck);

router.get('/stats',              getStats);
router.get('/users',              getUsers);
router.patch('/users/:id/toggle-suspend', toggleSuspend);
router.delete('/users/:id',       deleteUser);
router.get('/analytics',          getApplicationAnalytics);

module.exports = router;