const express = require('express');
const Joi = require('joi');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');

const router = express.Router();

// Validation schemas
const createRatingSchema = Joi.object({
  orderId: Joi.string().required(),
  ratingValue: Joi.number().integer().min(1).max(5).required(),
  comment: Joi.string().optional()
});

const updateRatingSchema = Joi.object({
  ratingValue: Joi.number().integer().min(1).max(5).optional(),
  comment: Joi.string().optional()
});

// Create rating - implements createRating() method from UML
router.post('/', authenticateToken, authorizeRoles('CUSTOMER'), async (req, res, next) => {
  try {
    const { error, value } = createRatingSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        details: error.details
      });
    }

    const { orderId, ratingValue, comment } = value;
    const customerId = req.user.customer.id;

    // Verify order exists and belongs to customer
    const order = await prisma.order.findFirst({
      where: {
        id: orderId,
        customerId: customerId,
        orderStatus: 'DELIVERED' // Only delivered orders can be rated
      },
      include: {
        orderItems: {
          include: {
            product: {
              include: {
                supplier: true
              }
            }
          }
        }
      }
    });

    if (!order) {
      throw new AppError('Order not found or not eligible for rating', 404);
    }

    // Check if rating already exists for this order
    const existingRating = await prisma.rating.findFirst({
      where: {
        orderId: orderId,
        customerId: customerId
      }
    });

    if (existingRating) {
      throw new AppError('Rating already exists for this order', 409);
    }

    // Get supplier from the order (assuming single supplier per order for simplicity)
    const supplierId = order.orderItems[0].product.supplierId;

    const rating = await prisma.rating.create({
      data: {
        customerId,
        supplierId,
        orderId,
        ratingValue,
        comment
      },
      include: {
        customer: {
          include: {
            user: {
              select: {
                name: true,
                email: true
              }
            }
          }
        },
        supplier: {
          include: {
            user: {
              select: {
                name: true,
                email: true
              }
            }
          }
        },
        order: {
          select: {
            id: true,
            totalPrice: true,
            createdAt: true
          }
        }
      }
    });

    // Create notification for supplier
    await prisma.notification.create({
      data: {
        userId: order.orderItems[0].product.supplier.userId,
        message: `New ${ratingValue}-star rating received for Order #${orderId}`,
        type: 'INFO',
        isRead: false
      }
    });

    res.status(201).json({
      success: true,
      message: 'Rating created successfully',
      data: { rating }
    });

  } catch (error) {
    next(error);
  }
});

// Get ratings with filtering and pagination
router.get('/', authenticateToken, async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 10,
      supplierId,
      customerId,
      minRating,
      maxRating,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Build where clause based on user type and filters
    let whereClause = {};

    // Role-based filtering
    if (req.user.userType === 'CUSTOMER') {
      whereClause.customerId = req.user.customer.id;
    } else if (req.user.userType === 'SUPPLIER') {
      whereClause.supplierId = req.user.supplier.id;
    }

    // Additional filters for admins
    if (req.user.userType === 'ADMIN') {
      if (supplierId) whereClause.supplierId = supplierId;
      if (customerId) whereClause.customerId = customerId;
    }

    // Rating range filter
    if (minRating || maxRating) {
      whereClause.ratingValue = {};
      if (minRating) whereClause.ratingValue.gte = parseInt(minRating);
      if (maxRating) whereClause.ratingValue.lte = parseInt(maxRating);
    }

    // Build orderBy clause
    const orderBy = {};
    orderBy[sortBy] = sortOrder;

    const [ratings, total] = await Promise.all([
      prisma.rating.findMany({
        where: whereClause,
        include: {
          customer: {
            include: {
              user: {
                select: {
                  name: true,
                  email: true
                }
              }
            }
          },
          supplier: {
            include: {
              user: {
                select: {
                  name: true,
                  email: true
                }
              }
            }
          },
          order: {
            select: {
              id: true,
              totalPrice: true,
              createdAt: true
            }
          }
        },
        orderBy,
        skip,
        take: parseInt(limit)
      }),
      prisma.rating.count({ where: whereClause })
    ]);

    res.json({
      success: true,
      data: {
        ratings,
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

// Get single rating by ID
router.get('/:id', authenticateToken, async (req, res, next) => {
  try {
    const { id } = req.params;

    const rating = await prisma.rating.findUnique({
      where: { id },
      include: {
        customer: {
          include: {
            user: {
              select: {
                name: true,
                email: true
              }
            }
          }
        },
        supplier: {
          include: {
            user: {
              select: {
                name: true,
                email: true
              }
            }
          }
        },
        order: {
          select: {
            id: true,
            totalPrice: true,
            createdAt: true
          }
        }
      }
    });

    if (!rating) {
      throw new AppError('Rating not found', 404);
    }

    // Check authorization
    let hasAccess = false;
    
    if (req.user.userType === 'ADMIN') {
      hasAccess = true;
    } else if (req.user.userType === 'CUSTOMER' && rating.customerId === req.user.customer.id) {
      hasAccess = true;
    } else if (req.user.userType === 'SUPPLIER' && rating.supplierId === req.user.supplier.id) {
      hasAccess = true;
    }

    if (!hasAccess) {
      throw new AppError('Unauthorized access to rating', 403);
    }

    res.json({
      success: true,
      data: { rating }
    });

  } catch (error) {
    next(error);
  }
});

// Update rating - implements updateRating() method from UML
router.put('/:id', authenticateToken, authorizeRoles('CUSTOMER'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const { error, value } = updateRatingSchema.validate(req.body);
    
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        details: error.details
      });
    }

    const existingRating = await prisma.rating.findUnique({
      where: { id },
      include: {
        supplier: {
          include: { user: true }
        }
      }
    });

    if (!existingRating) {
      throw new AppError('Rating not found', 404);
    }

    // Check authorization - only the customer who created the rating can update it
    if (existingRating.customerId !== req.user.customer.id) {
      throw new AppError('Unauthorized to update this rating', 403);
    }

    const updatedRating = await prisma.rating.update({
      where: { id },
      data: value,
      include: {
        customer: {
          include: {
            user: {
              select: {
                name: true,
                email: true
              }
            }
          }
        },
        supplier: {
          include: {
            user: {
              select: {
                name: true,
                email: true
              }
            }
          }
        },
        order: {
          select: {
            id: true,
            totalPrice: true,
            createdAt: true
          }
        }
      }
    });

    // Create notification for supplier if rating value changed
    if (value.ratingValue && value.ratingValue !== existingRating.ratingValue) {
      await prisma.notification.create({
        data: {
          userId: existingRating.supplier.userId,
          message: `Rating updated to ${value.ratingValue} stars for Order #${existingRating.orderId}`,
          type: 'INFO',
          isRead: false
        }
      });
    }

    res.json({
      success: true,
      message: 'Rating updated successfully',
      data: { rating: updatedRating }
    });

  } catch (error) {
    next(error);
  }
});

// Delete rating - implements deleteRating() method from UML
router.delete('/:id', authenticateToken, async (req, res, next) => {
  try {
    const { id } = req.params;

    const rating = await prisma.rating.findUnique({
      where: { id }
    });

    if (!rating) {
      throw new AppError('Rating not found', 404);
    }

    // Check authorization (customer can delete their own, admin can delete any)
    if (req.user.userType !== 'ADMIN' && rating.customerId !== req.user.customer.id) {
      throw new AppError('Unauthorized to delete this rating', 403);
    }

    await prisma.rating.delete({
      where: { id }
    });

    res.json({
      success: true,
      message: 'Rating deleted successfully'
    });

  } catch (error) {
    next(error);
  }
});

// Get supplier ratings summary - implements viewRatings() method from UML
router.get('/supplier/:supplierId/summary', async (req, res, next) => {
  try {
    const { supplierId } = req.params;

    // Check if supplier exists
    const supplier = await prisma.supplier.findUnique({
      where: { id: supplierId },
      include: {
        user: {
          select: {
            name: true,
            email: true
          }
        }
      }
    });

    if (!supplier) {
      throw new AppError('Supplier not found', 404);
    }

    const [
      totalRatings,
      averageRating,
      ratingDistribution,
      recentRatings
    ] = await Promise.all([
      prisma.rating.count({ where: { supplierId } }),
      prisma.rating.aggregate({
        where: { supplierId },
        _avg: { ratingValue: true }
      }),
      prisma.rating.groupBy({
        by: ['ratingValue'],
        where: { supplierId },
        _count: { ratingValue: true }
      }),
      prisma.rating.findMany({
        where: { supplierId },
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: {
          customer: {
            include: {
              user: {
                select: {
                  name: true
                }
              }
            }
          }
        }
      })
    ]);

    const distribution = ratingDistribution.reduce((acc, item) => {
      acc[`${item.ratingValue}_star`] = item._count.ratingValue;
      return acc;
    }, {});

    res.json({
      success: true,
      data: {
        supplier,
        totalRatings,
        averageRating: averageRating._avg.ratingValue || 0,
        ratingDistribution: distribution,
        recentRatings
      }
    });

  } catch (error) {
    next(error);
  }
});

// Get customer's ratings history
router.get('/customer/my-ratings', authenticateToken, authorizeRoles('CUSTOMER'), async (req, res, next) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const customerId = req.user.customer.id;

    const [ratings, total] = await Promise.all([
      prisma.rating.findMany({
        where: { customerId },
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
          },
          order: {
            select: {
              id: true,
              totalPrice: true,
              createdAt: true
            }
          }
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: parseInt(limit)
      }),
      prisma.rating.count({ where: { customerId } })
    ]);

    res.json({
      success: true,
      data: {
        ratings,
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

// Get rating statistics
router.get('/stats/overview', authenticateToken, async (req, res, next) => {
  try {
    let whereClause = {};
    
    // Filter based on user type
    if (req.user.userType === 'CUSTOMER') {
      whereClause.customerId = req.user.customer.id;
    } else if (req.user.userType === 'SUPPLIER') {
      whereClause.supplierId = req.user.supplier.id;
    }

    const [
      totalRatings,
      averageRating,
      ratingDistribution,
      topRatedSuppliers
    ] = await Promise.all([
      prisma.rating.count({ where: whereClause }),
      prisma.rating.aggregate({
        where: whereClause,
        _avg: { ratingValue: true }
      }),
      prisma.rating.groupBy({
        by: ['ratingValue'],
        where: whereClause,
        _count: { ratingValue: true }
      }),
      // Only for admin view
      req.user.userType === 'ADMIN' ? prisma.rating.groupBy({
        by: ['supplierId'],
        _avg: { ratingValue: true },
        _count: { ratingValue: true },
        having: {
          ratingValue: {
            _count: {
              gte: 1
            }
          }
        },
        orderBy: {
          _avg: {
            ratingValue: 'desc'
          }
        },
        take: 5
      }) : []
    ]);

    const distribution = ratingDistribution.reduce((acc, item) => {
      acc[`${item.ratingValue}_star`] = item._count.ratingValue;
      return acc;
    }, {});

    let topSuppliers = [];
    if (req.user.userType === 'ADMIN' && topRatedSuppliers.length > 0) {
      const supplierIds = topRatedSuppliers.map(s => s.supplierId);
      const suppliers = await prisma.supplier.findMany({
        where: { id: { in: supplierIds } },
        include: {
          user: {
            select: {
              name: true,
              email: true
            }
          }
        }
      });

      topSuppliers = topRatedSuppliers.map(rating => {
        const supplier = suppliers.find(s => s.id === rating.supplierId);
        return {
          supplier,
          averageRating: rating._avg.ratingValue,
          totalRatings: rating._count.ratingValue
        };
      });
    }

    res.json({
      success: true,
      data: {
        totalRatings,
        averageRating: averageRating._avg.ratingValue || 0,
        ratingDistribution: distribution,
        ...(req.user.userType === 'ADMIN' && { topRatedSuppliers: topSuppliers })
      }
    });

  } catch (error) {
    next(error);
  }
});

module.exports = router;
