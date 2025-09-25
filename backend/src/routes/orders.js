const express = require('express');
const Joi = require('joi');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');

const router = express.Router();

// Validation schemas
const createOrderSchema = Joi.object({
  orderItems: Joi.array().items(
    Joi.object({
      productId: Joi.string().required(),
      quantity: Joi.number().integer().min(1).required()
    })
  ).min(1).required(),
  deliveryAddress: Joi.string().required(),
  notes: Joi.string().optional()
});

const updateOrderStatusSchema = Joi.object({
  orderStatus: Joi.string().valid(
    'PENDING', 'CONFIRMED', 'PREPARING', 'OUT_FOR_DELIVERY', 
    'DELIVERED', 'CANCELLED', 'RETURNED'
  ).required(),
  notes: Joi.string().optional()
});

// Create order - implements createOrder() method from UML
router.post('/', authenticateToken, authorizeRoles('CUSTOMER'), async (req, res, next) => {
  try {
    const { error, value } = createOrderSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        details: error.details
      });
    }

    const { orderItems, deliveryAddress, notes } = value;
    const customerId = req.user.customer.id;

    // Validate products and calculate total
    let totalPrice = 0;
    const validatedItems = [];

    for (const item of orderItems) {
      const product = await prisma.product.findUnique({
        where: { id: item.productId },
        include: { supplier: true }
      });

      if (!product) {
        throw new AppError(`Product with ID ${item.productId} not found`, 404);
      }

      const itemTotal = product.price * item.quantity;
      totalPrice += itemTotal;

      validatedItems.push({
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: product.price,
        totalPrice: itemTotal
      });
    }

    // Create order with items in a transaction
    const order = await prisma.$transaction(async (tx) => {
      const newOrder = await tx.order.create({
        data: {
          customerId,
          totalPrice,
          orderStatus: 'PENDING',
          deliveryAddress,
          notes
        }
      });

      // Create order items
      await tx.orderItem.createMany({
        data: validatedItems.map(item => ({
          orderId: newOrder.id,
          ...item
        }))
      });

      // Return order with items and product details
      return await tx.order.findUnique({
        where: { id: newOrder.id },
        include: {
          orderItems: {
            include: {
              product: {
                include: {
                  supplier: {
                    include: {
                      user: {
                        select: {
                          name: true,
                          email: true,
                          phoneNumber: true
                        }
                      }
                    }
                  }
                }
              }
            }
          },
          customer: {
            include: {
              user: {
                select: {
                  name: true,
                  email: true,
                  phoneNumber: true
                }
              }
            }
          }
        }
      });
    });

    // Create notifications for suppliers
    const supplierIds = [...new Set(order.orderItems.map(item => item.product.supplierId))];
    
    for (const supplierId of supplierIds) {
      const supplier = await prisma.supplier.findUnique({
        where: { id: supplierId },
        include: { user: true }
      });

      await prisma.notification.create({
        data: {
          userId: supplier.userId,
          message: `New order received: Order #${order.id}`,
          isRead: false
        }
      });
    }

    res.status(201).json({
      success: true,
      message: 'Order created successfully',
      data: { order }
    });

  } catch (error) {
    next(error);
  }
});

// Get orders with filtering and pagination
router.get('/', authenticateToken, async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 10,
      status,
      customerId,
      supplierId,
      startDate,
      endDate
    } = req.query;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Build where clause based on user type and filters
    let whereClause = {};

    // Role-based filtering
    if (req.user.userType === 'CUSTOMER') {
      whereClause.customerId = req.user.customer.id;
    } else if (req.user.userType === 'SUPPLIER') {
      whereClause.orderItems = {
        some: {
          product: {
            supplierId: req.user.supplier.id
          }
        }
      };
    } else if (req.user.userType === 'DELIVERY_AGENT') {
      whereClause.deliveryAgentId = req.user.deliveryAgent.id;
    }

    // Additional filters for admins
    if (req.user.userType === 'ADMIN') {
      if (customerId) whereClause.customerId = customerId;
      if (supplierId) {
        whereClause.orderItems = {
          some: {
            product: {
              supplierId: supplierId
            }
          }
        };
      }
    }

    // Status filter
    if (status) {
      whereClause.orderStatus = status;
    }

    // Date range filter
    if (startDate || endDate) {
      whereClause.createdAt = {};
      if (startDate) whereClause.createdAt.gte = new Date(startDate);
      if (endDate) whereClause.createdAt.lte = new Date(endDate);
    }

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where: whereClause,
        include: {
          customer: {
            include: {
              user: {
                select: {
                  name: true,
                  email: true,
                  phoneNumber: true
                }
              }
            }
          },
          deliveryAgent: {
            include: {
              user: {
                select: {
                  name: true,
                  email: true,
                  phoneNumber: true
                }
              }
            }
          },
          orderItems: {
            include: {
              product: {
                include: {
                  supplier: {
                    include: {
                      user: {
                        select: {
                          name: true,
                          email: true
                        }
                      }
                    }
                  }
                }
              }
            }
          },
          payment: true
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: parseInt(limit)
      }),
      prisma.order.count({ where: whereClause })
    ]);

    res.json({
      success: true,
      data: {
        orders,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / parseInt(limit))
        }
      }
    });

  } catch (error) {
    next(error);
  }
});

// Get single order by ID
router.get('/:id', authenticateToken, async (req, res, next) => {
  try {
    const { id } = req.params;

    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        customer: {
          include: {
            user: {
              select: {
                name: true,
                email: true,
                phoneNumber: true
              }
            }
          }
        },
        deliveryAgent: {
          include: {
            user: {
              select: {
                name: true,
                email: true,
                phoneNumber: true
              }
            }
          }
        },
        orderItems: {
          include: {
            product: {
              include: {
                supplier: {
                  include: {
                    user: {
                      select: {
                        name: true,
                        email: true
                      }
                    }
                  }
                }
              }
            }
          }
        },
        payment: true
      }
    });

    if (!order) {
      throw new AppError('Order not found', 404);
    }

    // Check authorization
    let hasAccess = false;
    
    if (req.user.userType === 'ADMIN') {
      hasAccess = true;
    } else if (req.user.userType === 'CUSTOMER' && order.customerId === req.user.customer.id) {
      hasAccess = true;
    } else if (req.user.userType === 'DELIVERY_AGENT' && order.deliveryAgentId === req.user.deliveryAgent.id) {
      hasAccess = true;
    } else if (req.user.userType === 'SUPPLIER') {
      // Check if supplier has products in this order
      const supplierProducts = order.orderItems.some(item => 
        item.product.supplierId === req.user.supplier.id
      );
      hasAccess = supplierProducts;
    }

    if (!hasAccess) {
      throw new AppError('Unauthorized access to order', 403);
    }

    res.json({
      success: true,
      data: { order }
    });

  } catch (error) {
    next(error);
  }
});

// Update order status - implements updateOrderStatus() method from UML
router.patch('/:id/status', authenticateToken, authorizeRoles('ADMIN', 'SUPPLIER', 'DELIVERY_AGENT'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const { error, value } = updateOrderStatusSchema.validate(req.body);
    
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        details: error.details
      });
    }

    const { orderStatus, notes } = value;

    // Get order with current status
    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        orderItems: {
          include: {
            product: true
          }
        },
        customer: {
          include: { user: true }
        }
      }
    });

    if (!order) {
      throw new AppError('Order not found', 404);
    }

    // Check authorization based on user type and status transition
    if (req.user.userType === 'SUPPLIER') {
      // Suppliers can only confirm/reject pending orders for their products
      const hasSupplierProducts = order.orderItems.some(item => 
        item.product.supplierId === req.user.supplier.id
      );
      
      if (!hasSupplierProducts) {
        throw new AppError('Unauthorized to update this order', 403);
      }

      if (!['CONFIRMED', 'CANCELLED'].includes(orderStatus) || order.orderStatus !== 'PENDING') {
        throw new AppError('Suppliers can only confirm or cancel pending orders', 400);
      }
    } else if (req.user.userType === 'DELIVERY_AGENT') {
      // Delivery agents can update delivery-related statuses
      if (!['OUT_FOR_DELIVERY', 'DELIVERED', 'RETURNED'].includes(orderStatus)) {
        throw new AppError('Delivery agents can only update delivery statuses', 400);
      }

      if (order.deliveryAgentId !== req.user.deliveryAgent.id) {
        throw new AppError('Unauthorized to update this order', 403);
      }
    }

    // Validate status transitions
    const validTransitions = {
      'PENDING': ['CONFIRMED', 'CANCELLED'],
      'CONFIRMED': ['PREPARING', 'CANCELLED'],
      'PREPARING': ['OUT_FOR_DELIVERY', 'CANCELLED'],
      'OUT_FOR_DELIVERY': ['DELIVERED', 'RETURNED'],
      'DELIVERED': [],
      'CANCELLED': [],
      'RETURNED': ['PREPARING']
    };

    if (!validTransitions[order.orderStatus].includes(orderStatus)) {
      throw new AppError(`Invalid status transition from ${order.orderStatus} to ${orderStatus}`, 400);
    }

    // Update order status
    const updatedOrder = await prisma.order.update({
      where: { id },
      data: {
        orderStatus,
        ...(notes && { notes: order.notes ? `${order.notes}\n${notes}` : notes })
      },
      include: {
        customer: {
          include: { user: true }
        },
        orderItems: {
          include: {
            product: {
              include: {
                supplier: {
                  include: { user: true }
                }
              }
            }
          }
        }
      }
    });

    // Create notification for customer
    await prisma.notification.create({
      data: {
        userId: order.customer.userId,
        message: `Order #${order.id} status updated to ${orderStatus}`,
        isRead: false
      }
    });

    res.json({
      success: true,
      message: 'Order status updated successfully',
      data: { order: updatedOrder }
    });

  } catch (error) {
    next(error);
  }
});

// Assign delivery agent to order
router.patch('/:id/assign-delivery', authenticateToken, authorizeRoles('ADMIN'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const assignSchema = Joi.object({
      deliveryAgentId: Joi.string().required()
    });

    const { error, value } = assignSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        details: error.details
      });
    }

    const { deliveryAgentId } = value;

    // Check if order exists and is in correct status
    const order = await prisma.order.findUnique({
      where: { id },
      include: { customer: { include: { user: true } } }
    });

    if (!order) {
      throw new AppError('Order not found', 404);
    }

    if (!['CONFIRMED', 'PREPARING'].includes(order.orderStatus)) {
      throw new AppError('Order must be confirmed or preparing to assign delivery agent', 400);
    }

    // Check if delivery agent exists
    const deliveryAgent = await prisma.deliveryAgent.findUnique({
      where: { id: deliveryAgentId },
      include: { user: true }
    });

    if (!deliveryAgent) {
      throw new AppError('Delivery agent not found', 404);
    }

    // Update order with delivery agent
    const updatedOrder = await prisma.order.update({
      where: { id },
      data: { deliveryAgentId },
      include: {
        deliveryAgent: {
          include: { user: true }
        }
      }
    });

    // Create notifications
    await Promise.all([
      prisma.notification.create({
        data: {
          userId: order.customer.userId,
          message: `Delivery agent assigned to your order #${order.id}`,
          isRead: false
        }
      }),
      prisma.notification.create({
        data: {
          userId: deliveryAgent.userId,
          message: `You have been assigned to deliver order #${order.id}`,
          isRead: false
        }
      })
    ]);

    res.json({
      success: true,
      message: 'Delivery agent assigned successfully',
      data: { order: updatedOrder }
    });

  } catch (error) {
    next(error);
  }
});

// Cancel order - implements cancelOrder() method from UML
router.patch('/:id/cancel', authenticateToken, async (req, res, next) => {
  try {
    const { id } = req.params;
    const cancelSchema = Joi.object({
      reason: Joi.string().required()
    });

    const { error, value } = cancelSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        details: error.details
      });
    }

    const { reason } = value;

    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        customer: { include: { user: true } },
        orderItems: {
          include: {
            product: {
              include: {
                supplier: { include: { user: true } }
              }
            }
          }
        }
      }
    });

    if (!order) {
      throw new AppError('Order not found', 404);
    }

    // Check authorization
    if (req.user.userType === 'CUSTOMER' && order.customerId !== req.user.customer.id) {
      throw new AppError('Unauthorized to cancel this order', 403);
    }

    // Check if order can be cancelled
    if (['DELIVERED', 'CANCELLED'].includes(order.orderStatus)) {
      throw new AppError('Order cannot be cancelled', 400);
    }

    // Update order status
    const updatedOrder = await prisma.order.update({
      where: { id },
      data: {
        orderStatus: 'CANCELLED',
        notes: order.notes ? `${order.notes}\nCancelled: ${reason}` : `Cancelled: ${reason}`
      }
    });

    // Create notifications for suppliers
    const supplierIds = [...new Set(order.orderItems.map(item => item.product.supplier.userId))];
    
    for (const supplierId of supplierIds) {
      await prisma.notification.create({
        data: {
          userId: supplierId,
          message: `Order #${order.id} has been cancelled`,
          isRead: false
        }
      });
    }

    res.json({
      success: true,
      message: 'Order cancelled successfully',
      data: { order: updatedOrder }
    });

  } catch (error) {
    next(error);
  }
});

// Get order statistics
router.get('/stats/overview', authenticateToken, async (req, res, next) => {
  try {
    let whereClause = {};
    
    // Filter based on user type
    if (req.user.userType === 'CUSTOMER') {
      whereClause.customerId = req.user.customer.id;
    } else if (req.user.userType === 'SUPPLIER') {
      whereClause.orderItems = {
        some: {
          product: {
            supplierId: req.user.supplier.id
          }
        }
      };
    } else if (req.user.userType === 'DELIVERY_AGENT') {
      whereClause.deliveryAgentId = req.user.deliveryAgent.id;
    }

    const [
      totalOrders,
      pendingOrders,
      completedOrders,
      cancelledOrders,
      totalRevenue,
      recentOrders
    ] = await Promise.all([
      prisma.order.count({ where: whereClause }),
      prisma.order.count({ where: { ...whereClause, orderStatus: 'PENDING' } }),
      prisma.order.count({ where: { ...whereClause, orderStatus: 'DELIVERED' } }),
      prisma.order.count({ where: { ...whereClause, orderStatus: 'CANCELLED' } }),
      prisma.order.aggregate({
        where: { ...whereClause, orderStatus: 'DELIVERED' },
        _sum: { totalPrice: true }
      }),
      prisma.order.findMany({
        where: whereClause,
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: {
          customer: {
            include: {
              user: { select: { name: true } }
            }
          }
        }
      })
    ]);

    res.json({
      success: true,
      data: {
        totalOrders,
        pendingOrders,
        completedOrders,
        cancelledOrders,
        totalRevenue: totalRevenue._sum.totalPrice || 0,
        recentOrders
      }
    });

  } catch (error) {
    next(error);
  }
});

module.exports = router;
