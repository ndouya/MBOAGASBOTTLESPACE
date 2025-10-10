const express = require('express');
const { body } = require('express-validator');
const adminController = require('../controllers/adminController');
const { authenticate, authorize } = require('../middleware/auth');
const validate = require('../middleware/validator');

const router = express.Router();

// All routes require authentication as ADMIN
router.use(authenticate);
router.use(authorize('ADMIN'));

// Dashboard & Analytics
router.get('/dashboard', adminController.getDashboard);
router.get('/analytics', adminController.getAnalytics);

// User Management
router.get('/users', adminController.getUsers);
router.get('/users/:id', adminController.getUserById);
router.post(
  '/users',
  [
    body('email').isEmail().normalizeEmail(),
    body('password').isLength({ min: 6 }),
    body('firstName').trim().notEmpty(),
    body('lastName').trim().notEmpty(),
    body('phone').trim().notEmpty(),
    body('role').isIn(['CUSTOMER', 'SUPPLIER', 'DELIVERY_AGENT', 'ADMIN']),
    validate,
  ],
  adminController.createUser
);
router.put('/users/:id', adminController.updateUser);
router.delete('/users/:id', adminController.deleteUser);

// Product Management
router.get('/products', adminController.getProducts);
router.post(
  '/products',
  [
    body('name').trim().notEmpty(),
    body('type').isIn(['FULL_BOTTLE', 'EMPTY_BOTTLE_EXCHANGE']),
    body('size').trim().notEmpty(),
    body('price').isInt({ min: 0 }),
    validate,
  ],
  adminController.createProduct
);
router.put('/products/:id', adminController.updateProduct);
router.delete('/products/:id', adminController.deleteProduct);

// Order Management
router.get('/orders', adminController.getAllOrders);
router.put(
  '/orders/:id/status',
  [
    body('status').isIn(['PENDING', 'CONFIRMED', 'ASSIGNED', 'IN_TRANSIT', 'DELIVERED', 'CANCELLED']),
    validate,
  ],
  adminController.updateOrderStatus
);

module.exports = router;
