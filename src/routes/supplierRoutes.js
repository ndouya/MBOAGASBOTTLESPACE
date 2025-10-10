const express = require('express');
const { body } = require('express-validator');
const supplierController = require('../controllers/supplierController');
const { authenticate, authorize } = require('../middleware/auth');
const validate = require('../middleware/validator');

const router = express.Router();

// All routes require authentication as SUPPLIER
router.use(authenticate);
router.use(authorize('SUPPLIER'));

// Dashboard
router.get('/dashboard', supplierController.getDashboard);

// Inventory
router.get('/inventory', supplierController.getInventory);
router.put(
  '/inventory',
  [
    body('productId').notEmpty(),
    body('quantity').isInt({ min: 0 }),
    validate,
  ],
  supplierController.updateInventory
);

// Orders
router.get('/orders', supplierController.getOrders);
router.get('/orders/:id', supplierController.getOrderById);
router.post('/orders/:id/accept', supplierController.acceptOrder);
router.post(
  '/orders/:id/assign-agent',
  [
    body('agentId').notEmpty(),
    validate,
  ],
  supplierController.assignDeliveryAgent
);

// Delivery Agents
router.get('/delivery-agents', supplierController.getDeliveryAgents);

module.exports = router;
