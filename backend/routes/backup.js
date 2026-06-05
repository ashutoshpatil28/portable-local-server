const express = require('express');
const router = express.Router();
const backupController = require('../controllers/backupController');
const { verifyToken, isAdmin } = require('../middleware/auth');

// All routes require authentication
router.use(verifyToken);

// Backup routes
router.post('/', isAdmin, backupController.createBackup);
router.get('/', isAdmin, backupController.getBackups);
router.get('/download/:backupId', isAdmin, backupController.downloadBackup);
router.delete('/:backupId', isAdmin, backupController.deleteBackup);
router.post('/:backupId/restore', isAdmin, backupController.restoreBackup);

module.exports = router;
