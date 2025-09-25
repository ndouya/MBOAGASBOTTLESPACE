const express = require('express');
const Joi = require('joi');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');

const router = express.Router();

// Validation schemas
const createProductSchema = Joi.object({
  name: Joi.string().min(2).required(),
  description: Joi.string().optional(),
  price: Joi.number().positive().required(),
  imageUrl: Joi.string().uri().optional()
});

const updateProductSchema = Joi.object({
  name: Joi.string().min(2).optional(),
  description: Joi.string().optional(),
  price: Joi.number().positive().optional(),
  imageUrl: Joi.string().uri().optional()
});

// Create product - implements createProduct() method from UML
router.post('/', authenticateToken, authorizeRoles('SUPPLIER'), async (req, res, next) => {
  try {
    const { error, value } = createProductSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        details: error.details
      });
    }

    const { name, description, price, imageUrl } = value;
    const supplierId = req.user.supplier.id;

    // Check if product with same name already exists for this supplier
    const existingProduct = await prisma.product.findFirst({
      where: {
        name: name,
        supplierId: supplierId
      }
    });

    if (existingProduct) {
      throw new AppError('Product with this name already exists', 409);
    }

    const product = await prisma.product.create({
      data: {
        name,
        description,
        price,
        imageUrl,
        supplierId
      },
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
    });

    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      data: { product }
    });

  } catch (error) {
    next(error);
  }
});

// Get all products with filtering and pagination
router.get('/', async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 10,
      search,
      supplierId,
      minPrice,
      maxPrice,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Build where clause
    let whereClause = {};

    if (search) {
      whereClause.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } }
      ];
    }

    if (supplierId) {
      whereClause.supplierId = supplierId;
    }

    if (minPrice || maxPrice) {
      whereClause.price = {};
      if (minPrice) whereClause.price.gte = parseFloat(minPrice);
      if (maxPrice) whereClause.price.lte = parseFloat(maxPrice);
    }

    // Build orderBy clause
    const orderBy = {};
    orderBy[sortBy] = sortOrder;

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where: whereClause,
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
        },
        orderBy,
        skip,
        take: parseInt(limit)
      }),
      prisma.product.count({ where: whereClause })
    ]);

    res.json({
      success: true,
      data: {
        products,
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

// Get single product by ID
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const product = await prisma.product.findUnique({
      where: { id },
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
    });

    if (!product) {
      throw new AppError('Product not found', 404);
    }

    res.json({
      success: true,
      data: { product }
    });

  } catch (error) {
    next(error);
  }
});

// Update product - implements updateProduct() method from UML
router.put('/:id', authenticateToken, authorizeRoles('SUPPLIER', 'ADMIN'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const { error, value } = updateProductSchema.validate(req.body);
    
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        details: error.details
      });
    }

    // Check if product exists
    const existingProduct = await prisma.product.findUnique({
      where: { id },
      include: { supplier: true }
    });

    if (!existingProduct) {
      throw new AppError('Product not found', 404);
    }

    // Check authorization (supplier can only update their own products)
    if (req.user.userType === 'SUPPLIER' && existingProduct.supplierId !== req.user.supplier.id) {
      throw new AppError('Unauthorized to update this product', 403);
    }

    const updatedProduct = await prisma.product.update({
      where: { id },
      data: value,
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
    });

    res.json({
      success: true,
      message: 'Product updated successfully',
      data: { product: updatedProduct }
    });

  } catch (error) {
    next(error);
  }
});

// Update product price - implements updatePrice() method from UML
router.patch('/:id/price', authenticateToken, authorizeRoles('SUPPLIER', 'ADMIN'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const priceSchema = Joi.object({
      price: Joi.number().positive().required()
    });

    const { error, value } = priceSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        details: error.details
      });
    }

    const { price } = value;

    // Check if product exists
    const existingProduct = await prisma.product.findUnique({
      where: { id },
      include: { supplier: true }
    });

    if (!existingProduct) {
      throw new AppError('Product not found', 404);
    }

    // Check authorization
    if (req.user.userType === 'SUPPLIER' && existingProduct.supplierId !== req.user.supplier.id) {
      throw new AppError('Unauthorized to update this product', 403);
    }

    const updatedProduct = await prisma.product.update({
      where: { id },
      data: { price },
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
    });

    res.json({
      success: true,
      message: 'Product price updated successfully',
      data: { product: updatedProduct }
    });

  } catch (error) {
    next(error);
  }
});

// Delete product - implements deleteProduct() method from UML
router.delete('/:id', authenticateToken, authorizeRoles('SUPPLIER', 'ADMIN'), async (req, res, next) => {
  try {
    const { id } = req.params;

    // Check if product exists
    const existingProduct = await prisma.product.findUnique({
      where: { id },
      include: { supplier: true }
    });

    if (!existingProduct) {
      throw new AppError('Product not found', 404);
    }

    // Check authorization
    if (req.user.userType === 'SUPPLIER' && existingProduct.supplierId !== req.user.supplier.id) {
      throw new AppError('Unauthorized to delete this product', 403);
    }

    // Check if product is used in any orders
    const orderItemsCount = await prisma.orderItem.count({
      where: { productId: id }
    });

    if (orderItemsCount > 0) {
      throw new AppError('Cannot delete product that has been ordered', 400);
    }

    await prisma.product.delete({
      where: { id }
    });

    res.json({
      success: true,
      message: 'Product deleted successfully'
    });

  } catch (error) {
    next(error);
  }
});

// Get products by supplier - implements viewProductSupplied() method from UML
router.get('/supplier/:supplierId', async (req, res, next) => {
  try {
    const { supplierId } = req.params;
    const { page = 1, limit = 10 } = req.query;

    const skip = (parseInt(page) - 1) * parseInt(limit);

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

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where: { supplierId },
        orderBy: { createdAt: 'desc' },
        skip,
        take: parseInt(limit)
      }),
      prisma.product.count({ where: { supplierId } })
    ]);

    res.json({
      success: true,
      data: {
        supplier,
        products,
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

// Get my products (for authenticated suppliers)
router.get('/my/products', authenticateToken, authorizeRoles('SUPPLIER'), async (req, res, next) => {
  try {
    const supplierId = req.user.supplier.id;
    const { page = 1, limit = 10, search } = req.query;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    let whereClause = { supplierId };

    if (search) {
      whereClause.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } }
      ];
    }

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where: whereClause,
        orderBy: { createdAt: 'desc' },
        skip,
        take: parseInt(limit)
      }),
      prisma.product.count({ where: whereClause })
    ]);

    res.json({
      success: true,
      data: {
        products,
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

// Get product statistics (for suppliers and admins)
router.get('/stats/overview', authenticateToken, authorizeRoles('SUPPLIER', 'ADMIN'), async (req, res, next) => {
  try {
    let whereClause = {};
    
    // If supplier, only show their products
    if (req.user.userType === 'SUPPLIER') {
      whereClause.supplierId = req.user.supplier.id;
    }

    const [
      totalProducts,
      averagePrice,
      mostExpensive,
      cheapest,
      recentProducts
    ] = await Promise.all([
      prisma.product.count({ where: whereClause }),
      prisma.product.aggregate({
        where: whereClause,
        _avg: { price: true }
      }),
      prisma.product.findFirst({
        where: whereClause,
        orderBy: { price: 'desc' },
        include: { supplier: { include: { user: { select: { name: true } } } } }
      }),
      prisma.product.findFirst({
        where: whereClause,
        orderBy: { price: 'asc' },
        include: { supplier: { include: { user: { select: { name: true } } } } }
      }),
      prisma.product.findMany({
        where: whereClause,
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: { supplier: { include: { user: { select: { name: true } } } } }
      })
    ]);

    res.json({
      success: true,
      data: {
        totalProducts,
        averagePrice: averagePrice._avg.price || 0,
        mostExpensive,
        cheapest,
        recentProducts
      }
    });

  } catch (error) {
    next(error);
  }
});

module.exports = router;
