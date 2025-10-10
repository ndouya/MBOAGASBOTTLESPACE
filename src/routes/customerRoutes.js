const express = require('express');
const { body } = require('express-validator');
const customerController = require('../controllers/customerController');
const { authenticate, authorize } = require('../middleware/auth');
const validate = require('../middleware/validator');

const router = express.Router();

// All routes require authentication as CUSTOMER
router.use(authenticate);
router.use(authorize('CUSTOMER'));

// Products
router.get('/products', customerController.getProducts);
router.get('/products/:id', customerController.getProductById);

// Orders
router.post(
  '/orders',
  [
    body('items').isArray({ min: 1 }),
    body('items.*.productId').notEmpty(),
    body('items.*.quantity').isInt({ min: 1 }),
    body('deliveryAddressId').notEmpty(),
    body('paymentMethod').optional().isIn(['CASH', 'MOBILE_MONEY', 'BANK_TRANSFER']),
    validate,
  ],
  customerController.createOrder
);
router.get('/orders', customerController.getOrders);
router.get('/orders/:id', customerController.getOrderById);
router.post('/orders/:id/cancel', customerController.cancelOrder);

// Addresses
router.get('/addresses', customerController.getAddresses);
router.post(
  '/addresses',
  [
    body('label').trim().notEmpty(),
    body('street').trim().notEmpty(),
    body('city').trim().notEmpty(),
    body('region').trim().notEmpty(),
    body('phone').trim().notEmpty(),
    validate,
  ],
  customerController.createAddress
);
router.put('/addresses/:id', customerController.updateAddress);
router.delete('/addresses/:id', customerController.deleteAddress);

// Notifications
router.get('/notifications', customerController.getNotifications);
router.post('/notifications/:id/read', customerController.markNotificationRead);

module.exports = router;
