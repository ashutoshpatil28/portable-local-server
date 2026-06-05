const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');
const { verifyToken, isAdmin } = require('../middleware/auth');

// All routes require authentication
router.use(verifyToken);

// Dashboard statistics
router.get('/stats', dashboardController.getDashboardStats);
router.get('/activity', dashboardController.getRecentActivity);
router.get('/analytics', dashboardController.getStorageAnalytics);

// Admin routes
router.get('/logs', verifyToken, isAdmin, dashboardController.getActivityLogs);

module.exports = router;
