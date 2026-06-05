const express = require('express');
const router = express.Router();
const searchController = require('../controllers/searchController');
const { verifyToken } = require('../middleware/auth');

// All routes require authentication
router.use(verifyToken);

// Search routes
router.get('/', searchController.search);
router.post('/advanced', searchController.advancedSearch);
router.get('/suggestions', searchController.getSearchSuggestions);

module.exports = router;
