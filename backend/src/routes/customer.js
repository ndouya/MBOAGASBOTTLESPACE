const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Joi = require('joi');
const { PrismaClient } = require('@prisma/client');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const prisma = new PrismaClient();

const router = express.Router();

// Validation schemas for customer app
const customerRegisterSchema = Joi.object({
  name: Joi.string().min(2).required(),
  phone_number: Joi.string().required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
  address: Joi.string().optional(),
  latitude: Joi.number().optional(),
  longitude: Joi.number().optional()
});

const customerLoginSchema = Joi.object({
  email: Joi.string().email().optional(),
  phone: Joi.string().optional(),
  password: Joi.string().required()
}).or('email', 'phone');

// Generate JWT token
const generateToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d'
  });
};

// Customer Registration
router.post('/register', async (req, res, next) => {
  try {
    const { error, value } = customerRegisterSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        details: error.details
      });
    }

    const { name, phone_number, email, password, address, latitude, longitude } = value;

    // Check if user already exists
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { email },
          { phoneNumber: phone_number }
        ]
      }
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'User with this email or phone number already exists'
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create user and customer profile in transaction
    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email,
          password: hashedPassword,
          name,
          phoneNumber: phone_number,
          userType: 'CUSTOMER'
        }
      });

      const customer = await tx.customer.create({
        data: {
          userId: user.id,
          latitude: latitude || null,
          longitude: longitude || null
        }
      });

      // Update user address if provided
      if (address) {
        await tx.user.update({
          where: { id: user.id },
          data: { address }
        });
      }

      return { user, customer };
    });

    // Generate token
    const token = generateToken(result.user.id);

    res.status(201).json({
      success: true,
      message: 'Account created successfully',
      user: {
        id: result.user.id,
        name: result.user.name,
        phone: result.user.phoneNumber,
        email: result.user.email,
        address: address
      },
      token
    });

  } catch (error) {
    next(error);
  }
});

// Customer Login
router.post('/login', async (req, res, next) => {
  try {
    const { error, value } = customerLoginSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        details: error.details
      });
    }

    const { email, phone, password } = value;

    // Find user by email or phone
    const user = await prisma.user.findFirst({
      where: {
        AND: [
          { userType: 'CUSTOMER' },
          {
            OR: [
              ...(email ? [{ email }] : []),
              ...(phone ? [{ phoneNumber: phone }] : [])
            ]
          }
        ]
      },
      include: {
        customer: true
      }
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Check password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Generate token
    const token = generateToken(user.id);

    res.json({
      success: true,
      message: 'Login successful',
      user: {
        id: user.id,
        name: user.name,
        phone: user.phoneNumber,
        email: user.email,
        address: user.address
      },
      token
    });

  } catch (error) {
    next(error);
  }
});

// Update Customer Profile
router.put('/profile', authenticateToken, async (req, res, next) => {
  try {
    // Ensure user is a customer
    if (req.user.userType !== 'CUSTOMER') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Customer account required.'
      });
    }

    const updateSchema = Joi.object({
      name: Joi.string().min(2).optional(),
      phone: Joi.string().optional(),
      email: Joi.string().email().optional(),
      address: Joi.string().optional(),
      latitude: Joi.number().optional(),
      longitude: Joi.number().optional()
    });

    const { error, value } = updateSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        details: error.details
      });
    }

    const { name, phone, email, address, latitude, longitude } = value;
    const userId = req.user.id;

    // Update user and customer profile in transaction
    const updatedData = await prisma.$transaction(async (tx) => {
      // Update base user data
      const userUpdateData = {};
      if (name) userUpdateData.name = name;
      if (phone) userUpdateData.phoneNumber = phone;
      if (email) userUpdateData.email = email;

      const user = await tx.user.update({
        where: { id: userId },
        data: userUpdateData,
        include: {
          customer: true
        }
      });

      // Update customer profile
      if (address !== undefined || latitude !== undefined || longitude !== undefined) {
        await tx.customer.update({
          where: { userId },
          data: {
            ...(address !== undefined && { address }),
            ...(latitude !== undefined && { latitude }),
            ...(longitude !== undefined && { longitude })
          }
        });
      }

      return user;
    });

    res.json({
      success: true,
      message: 'Profile updated successfully',
      user: {
        id: updatedData.id,
        name: updatedData.name,
        phone: updatedData.phoneNumber,
        email: updatedData.email,
        address: updatedData.address
      }
    });

  } catch (error) {
    next(error);
  }
});

// Get Customer Profile
router.get('/profile', authenticateToken, async (req, res, next) => {
  try {
    // Ensure user is a customer
    if (req.user.userType !== 'CUSTOMER') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Customer account required.'
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: {
        customer: true
      }
    });

    res.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        phone: user.phoneNumber,
        email: user.email,
        address: user.address,
        latitude: user.customer?.latitude,
        longitude: user.customer?.longitude
      }
    });

  } catch (error) {
    next(error);
  }
});

// Get Products for Customer
router.get('/products', authenticateToken, async (req, res, next) => {
  try {
    // Ensure user is a customer
    if (req.user.userType !== 'CUSTOMER') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Customer account required.'
      });
    }

    const products = await prisma.product.findMany({
      include: {
        supplier: {
          include: {
            user: {
              select: {
                name: true
              }
            }
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    const formattedProducts = products.map(product => ({
      id: product.id,
      name: product.name,
      price: product.price,
      description: product.description,
      imageUrl: product.imageUrl,
      supplier: product.supplier?.user?.name || 'Unknown Supplier'
    }));

    res.json({
      success: true,
      products: formattedProducts
    });

  } catch (error) {
    next(error);
  }
});

// Place Order
router.post('/orders', authenticateToken, async (req, res, next) => {
  try {
    // Ensure user is a customer
    if (req.user.userType !== 'CUSTOMER') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Customer account required.'
      });
    }

    const orderSchema = Joi.object({
      productId: Joi.string().required(),
      quantity: Joi.number().integer().min(1).required(),
      deliveryAddress: Joi.string().required(),
      deliveryLatitude: Joi.number().optional(),
      deliveryLongitude: Joi.number().optional(),
      notes: Joi.string().optional()
    });

    const { error, value } = orderSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        details: error.details
      });
    }

    const { productId, quantity, deliveryAddress, deliveryLatitude, deliveryLongitude, notes } = value;

    // Find customer record
    const customer = await prisma.customer.findUnique({
      where: { userId: req.user.id }
    });

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer profile not found'
      });
    }

    // Get product details
    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: {
        supplier: true
      }
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    // Calculate total amount
    const totalAmount = product.price * quantity;
    const deliveryFee = 1000; // Fixed delivery fee in FCFA
    const finalAmount = totalAmount + deliveryFee;

    // Create order and order item
    const result = await prisma.$transaction(async (tx) => {
      const order = await tx.order.create({
        data: {
          customerId: customer.id,
          totalPrice: finalAmount,
          deliveryAddress,
          notes,
          orderStatus: 'PENDING'
        }
      });

      const orderItem = await tx.orderItem.create({
        data: {
          orderId: order.id,
          productId,
          quantity,
          unitPrice: product.price,
          totalPrice: totalAmount
        }
      });

      return { order, orderItem };
    });

    res.status(201).json({
      success: true,
      message: 'Order placed successfully',
      order: {
        id: result.order.id,
        quantity: result.orderItem.quantity,
        totalAmount: result.order.totalPrice,
        status: result.order.orderStatus,
        createdAt: result.order.createdAt
      }
    });

  } catch (error) {
    next(error);
  }
});

// Get Customer Orders
router.get('/orders', authenticateToken, async (req, res, next) => {
  try {
    // Ensure user is a customer
    if (req.user.userType !== 'CUSTOMER') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Customer account required.'
      });
    }

    // Find customer record
    const customer = await prisma.customer.findUnique({
      where: { userId: req.user.id }
    });

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer profile not found'
      });
    }

    const orders = await prisma.order.findMany({
      where: {
        customerId: customer.id
      },
      include: {
        orderItems: {
          include: {
            product: {
              include: {
                supplier: {
                  include: {
                    user: true
                  }
                }
              }
            }
          }
        },
        deliveryAgent: {
          include: {
            user: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    const formattedOrders = orders.map(order => ({
      id: order.id,
      items: order.orderItems.map(item => ({
        productName: item.product.name,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        totalPrice: item.totalPrice,
        supplier: item.product.supplier?.user?.name || 'Unknown Supplier'
      })),
      totalAmount: order.totalPrice,
      status: order.orderStatus,
      deliveryAddress: order.deliveryAddress,
      deliveryAgent: order.deliveryAgent ? {
        name: order.deliveryAgent.user.name,
        phone: order.deliveryAgent.user.phoneNumber
      } : null,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt
    }));

    res.json({
      success: true,
      orders: formattedOrders
    });

  } catch (error) {
    next(error);
  }
});

// Track Order
router.get('/orders/:orderId/track', authenticateToken, async (req, res, next) => {
  try {
    // Ensure user is a customer
    if (req.user.userType !== 'CUSTOMER') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Customer account required.'
      });
    }

    const { orderId } = req.params;

    // Find customer record
    const customer = await prisma.customer.findUnique({
      where: { userId: req.user.id }
    });

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer profile not found'
      });
    }

    const order = await prisma.order.findFirst({
      where: {
        id: orderId,
        customerId: customer.id
      },
      include: {
        orderItems: {
          include: {
            product: true
          }
        },
        deliveryAgent: {
          include: {
            user: true
          }
        }
      }
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Get delivery agent location if assigned
    let driverLocation = null;
    let estimatedArrival = null;
    // Include customer's saved location
    const customerRecord = await prisma.customer.findUnique({
      where: { userId: req.user.id },
      select: { latitude: true, longitude: true }
    });
    const customerLocation = customerRecord && customerRecord.latitude != null && customerRecord.longitude != null
      ? { latitude: customerRecord.latitude, longitude: customerRecord.longitude }
      : null;

    if (order.deliveryAgent) {
      driverLocation = {
        latitude: order.deliveryAgent.currentLatitude || 5.6037,
        longitude: order.deliveryAgent.currentLongitude || -0.1870
      };
      estimatedArrival = '15 minutes'; // Mock estimation
    }

    // Normalize status for mobile app where IN_TRANSIT is used instead of OUT_FOR_DELIVERY
    const normalizedStatus = order.orderStatus === 'OUT_FOR_DELIVERY' ? 'IN_TRANSIT' : order.orderStatus;

    res.json({
      success: true,
      order: {
        id: order.id,
        status: normalizedStatus,
        items: order.orderItems.map(item => ({
          productName: item.product.name,
          quantity: item.quantity
        })),
        totalAmount: order.totalPrice,
        deliveryAddress: order.deliveryAddress,
        driverLocation,
        customerLocation,
        estimatedArrival,
        deliveryAgent: order.deliveryAgent ? {
          name: order.deliveryAgent.user.name,
          phone: order.deliveryAgent.user.phoneNumber
        } : null
      }
    });

  } catch (error) {
    next(error);
  }
});

// Cancel Order
router.put('/orders/:orderId/cancel', authenticateToken, async (req, res, next) => {
  try {
    // Ensure user is a customer
    if (req.user.userType !== 'CUSTOMER') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Customer account required.'
      });
    }

    const { orderId } = req.params;

    // Find customer record
    const customer = await prisma.customer.findUnique({
      where: { userId: req.user.id }
    });

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer profile not found'
      });
    }

    const order = await prisma.order.findFirst({
      where: {
        id: orderId,
        customerId: customer.id
      }
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    if (!['PENDING', 'CONFIRMED'].includes(order.orderStatus)) {
      return res.status(400).json({
        success: false,
        message: 'Order cannot be cancelled at this stage'
      });
    }

    await prisma.order.update({
      where: { id: orderId },
      data: { orderStatus: 'CANCELLED' }
    });

    res.json({
      success: true,
      message: 'Order cancelled successfully'
    });

  } catch (error) {
    next(error);
  }
});

module.exports = router;
