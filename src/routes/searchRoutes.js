const express = require('express');
const searchController = require('../controllers/searchController');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// Public search
router.get('/products', searchController.searchProducts);

// Popular products (public)
router.get('/popular', searchController.getPopularProducts);

// Personalized recommendations (authenticated)
router.get('/recommendations', authenticate, searchController.getRecommendations);

module.exports = router;
