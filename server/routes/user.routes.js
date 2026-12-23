const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller');
const { requireAuth } = require('../middleware/auth');
const { validatePreferences } = require('../middleware/validation');
const { actionLimiter } = require('../middleware/rateLimiter');

// Legacy routes
router.get('/user-preferences', requireAuth, userController.getUserPreferences);
router.put('/user-preferences/:username', requireAuth, actionLimiter, validatePreferences, userController.updateUserPreferences);
router.get('/export-data', requireAuth, userController.exportData);
router.delete('/unlink-trainer/:username', requireAuth, userController.unlinkTrainer);
router.delete('/delete-account', requireAuth, userController.deleteAccount);

// RESTful & namespaced aliases
router.get('/api/user/preferences', requireAuth, userController.getUserPreferences);
router.put('/api/user/preferences/:username', requireAuth, actionLimiter, validatePreferences, userController.updateUserPreferences);
router.get('/api/user/export', requireAuth, userController.exportData);
router.delete('/api/user/unlink/:username', requireAuth, userController.unlinkTrainer);
router.delete('/api/user/account', requireAuth, userController.deleteAccount);

module.exports = router;
