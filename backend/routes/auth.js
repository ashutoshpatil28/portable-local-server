const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { verifyToken, isAdmin } = require('../middleware/auth');
const { authRateLimiter } = require('../middleware/security');

// Public routes
router.post('/register', authRateLimiter, authController.register);
router.post('/login', authRateLimiter, authController.login);

// Protected routes
router.get('/me', verifyToken, authController.getCurrentUser);
router.put('/profile', verifyToken, authController.updateProfile);
router.put('/change-password', verifyToken, authController.changePassword);

// Admin routes
router.get('/users', verifyToken, isAdmin, authController.getAllUsers);
router.delete('/users/:userId', verifyToken, isAdmin, authController.deleteUser);

module.exports = router;
