const express = require('express');
const { body } = require('express-validator');
const deliveryAgentController = require('../controllers/deliveryAgentController');
const { authenticate, authorize } = require('../middleware/auth');
const validate = require('../middleware/validator');

const router = express.Router();

// All routes require authentication as DELIVERY_AGENT
router.use(authenticate);
router.use(authorize('DELIVERY_AGENT'));

// Dashboard
router.get('/dashboard', deliveryAgentController.getDashboard);

// Deliveries
router.get('/deliveries', deliveryAgentController.getDeliveries);
router.get('/deliveries/:id', deliveryAgentController.getDeliveryById);
router.post('/deliveries/:id/start', deliveryAgentController.startDelivery);
router.put(
  '/deliveries/:id/location',
  [
    body('location').notEmpty(),
    validate,
  ],
  deliveryAgentController.updateLocation
);
router.post(
  '/deliveries/:id/complete',
  [
    body('paymentReceived').optional().isBoolean(),
    validate,
  ],
  deliveryAgentController.completeDelivery
);

module.exports = router;
