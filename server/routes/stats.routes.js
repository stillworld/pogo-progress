const express = require('express');
const router = express.Router();
const statsController = require('../controllers/stats.controller');
const { requireAuth, optionalAuth } = require('../middleware/auth');
const { validateStats } = require('../middleware/validation');
const { actionLimiter } = require('../middleware/rateLimiter');

// Legacy routes
router.post('/post-data', optionalAuth, actionLimiter, validateStats, statsController.postData);
router.put('/update-data/:id', requireAuth, actionLimiter, validateStats, statsController.updateData);
router.delete('/delete-data/:id', requireAuth, actionLimiter, statsController.deleteData);
router.get('/get-data', optionalAuth, statsController.getData);
router.get('/get-chart-data', optionalAuth, statsController.getChartData);
router.get('/get-user-stats/:username', optionalAuth, statsController.getUserStats);

// RESTful & namespaced aliases
router.post('/api/stats', optionalAuth, actionLimiter, validateStats, statsController.postData);
router.put('/api/stats/:id', requireAuth, actionLimiter, validateStats, statsController.updateData);
router.delete('/api/stats/:id', requireAuth, actionLimiter, statsController.deleteData);
router.get('/api/stats', optionalAuth, statsController.getData);
router.get('/api/stats/chart', optionalAuth, statsController.getChartData);
router.get('/api/stats/user/:username', optionalAuth, statsController.getUserStats);

module.exports = router;
