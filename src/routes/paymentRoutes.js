const express = require('express');
const { body } = require('express-validator');
const paymentController = require('../controllers/paymentController');
const { authenticate, authorize } = require('../middleware/auth');
const validate = require('../middleware/validator');

const router = express.Router();

// Initialize payment (Customer)
router.post(
  '/initialize',
  authenticate,
  authorize('CUSTOMER'),
  [
    body('orderId').notEmpty(),
    validate,
  ],
  paymentController.initializePayment
);

// Process mobile money payment (Customer)
router.post(
  '/mobile-money',
  authenticate,
  authorize('CUSTOMER'),
  [
    body('orderId').notEmpty(),
    body('phoneNumber').notEmpty(),
    body('provider').isIn(['MTN', 'ORANGE']),
    validate,
  ],
  paymentController.processMobileMoneyPayment
);

// Verify payment status (Customer)
router.get(
  '/verify/:reference',
  authenticate,
  authorize('CUSTOMER'),
  paymentController.verifyPayment
);

// Payment callback (Public - webhook from Nkwa Pay)
router.post('/callback', paymentController.handlePaymentCallback);

// Get payment history for order (Customer/Admin)
router.get(
  '/history/:orderId',
  authenticate,
  authorize('CUSTOMER', 'ADMIN'),
  paymentController.getPaymentHistory
);

// Request refund (Admin only)
router.post(
  '/refund/:orderId',
  authenticate,
  authorize('ADMIN'),
  [
    body('amount').optional().isInt({ min: 0 }),
    body('reason').optional().trim(),
    validate,
  ],
  paymentController.requestRefund
);

module.exports = router;
