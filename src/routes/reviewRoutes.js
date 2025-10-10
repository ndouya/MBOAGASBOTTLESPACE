const express = require('express');
const { body } = require('express-validator');
const reviewController = require('../controllers/reviewController');
const { authenticate, authorize } = require('../middleware/auth');
const validate = require('../middleware/validator');

const router = express.Router();

// Create review (Customer only)
router.post(
  '/',
  authenticate,
  authorize('CUSTOMER'),
  [
    body('orderId').notEmpty(),
    body('rating').isInt({ min: 1, max: 5 }),
    body('comment').optional().trim(),
    validate,
  ],
  reviewController.createReview
);

// Get supplier reviews (Supplier only)
router.get(
  '/supplier',
  authenticate,
  authorize('SUPPLIER'),
  reviewController.getSupplierReviews
);

// Get customer reviews (Customer only)
router.get(
  '/customer',
  authenticate,
  authorize('CUSTOMER'),
  reviewController.getCustomerReviews
);

module.exports = router;
