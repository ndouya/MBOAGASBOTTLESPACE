const express = require('express');
const upload = require('../middleware/upload');
const uploadController = require('../controllers/uploadController');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

// Upload product image (Admin only)
router.post(
  '/product-image',
  authenticate,
  authorize('ADMIN', 'SUPPLIER'),
  upload.single('image'),
  uploadController.uploadProductImage
);

// Delete product image (Admin only)
router.delete(
  '/product-image/:filename',
  authenticate,
  authorize('ADMIN'),
  uploadController.deleteProductImage
);

module.exports = router;
