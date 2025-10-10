const express = require('express');
const { body } = require('express-validator');
const promoController = require('../controllers/promoController');
const { authenticate, authorize } = require('../middleware/auth');
const validate = require('../middleware/validator');

const router = express.Router();

// Create promo code (Admin only)
router.post(
  '/',
  authenticate,
  authorize('ADMIN'),
  [
    body('code').trim().notEmpty().isLength({ min: 3, max: 20 }),
    body('discountType').isIn(['PERCENTAGE', 'FIXED']),
    body('discountValue').isInt({ min: 1 }),
    body('minOrderAmount').optional().isInt({ min: 0 }),
    body('maxDiscount').optional().isInt({ min: 0 }),
    validate,
  ],
  promoController.createPromoCode
);

// Get all promo codes (Admin only)
router.get(
  '/all',
  authenticate,
  authorize('ADMIN'),
  promoController.getAllPromoCodes
);

// Get active promo codes (Customer)
router.get(
  '/active',
  authenticate,
  authorize('CUSTOMER'),
  promoController.getActivePromoCodes
);

// Validate promo code (Customer)
router.post(
  '/validate',
  authenticate,
  authorize('CUSTOMER'),
  [
    body('code').trim().notEmpty(),
    body('orderAmount').isInt({ min: 1 }),
    validate,
  ],
  promoController.validatePromoCode
);

// Apply promo code to order (Customer)
router.post(
  '/apply',
  authenticate,
  authorize('CUSTOMER'),
  [
    body('orderId').notEmpty(),
    body('code').trim().notEmpty(),
    validate,
  ],
  promoController.applyPromoCode
);

// Deactivate promo code (Admin only)
router.patch(
  '/:id/deactivate',
  authenticate,
  authorize('ADMIN'),
  promoController.deactivatePromoCode
);

module.exports = router;
