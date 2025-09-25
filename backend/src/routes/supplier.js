const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const Joi = require('joi');

const router = express.Router();
const prisma = new PrismaClient();

// Validation schemas
const supplierProfileSchema = Joi.object({
  name: Joi.string().min(2).max(100),
  phoneNumber: Joi.string().pattern(/^[0-9+\-\s()]+$/),
  address: Joi.string().max(500),
  companyName: Joi.string().min(2).max(200),
  businessLicense: Joi.string().max(100)
});

const productSchema = Joi.object({
  name: Joi.string().required().min(2).max(100),
  description: Joi.string().max(1000),
  price: Joi.number().positive().required(),
  imageUrl: Joi.string().uri().allow('')
});

// Get supplier dashboard data
router.get('/dashboard', authenticateToken, authorizeRoles(['SUPPLIER']), async (req, res) => {
  try {
    const supplier = await prisma.supplier.findUnique({
      where: { userId: req.user.id },
      include: {
        user: true,
        products: {
          include: {
            orderItems: {
              include: {
                order: true
              }
            }
          }
        }
      }
    });

    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: 'Supplier profile not found'
      });
    }

    // Calculate dashboard statistics
    const totalProducts = supplier.products.length;
    const totalOrders = supplier.products.reduce((acc, product) => 
      acc + product.orderItems.length, 0
    );
    
    const pendingOrders = supplier.products.reduce((acc, product) => 
      acc + product.orderItems.filter(item => 
        item.order.orderStatus === 'PENDING' || item.order.orderStatus === 'CONFIRMED'
      ).length, 0
    );

    const totalRevenue = supplier.products.reduce((acc, product) => 
      acc + product.orderItems.reduce((sum, item) => sum + item.totalPrice, 0), 0
    );

    // Recent orders (last 10)
    const recentOrders = supplier.products.flatMap(product => 
      product.orderItems.map(item => ({
        id: item.order.id,
        productName: product.name,
        quantity: item.quantity,
        totalPrice: item.totalPrice,
        status: item.order.orderStatus,
        createdAt: item.order.createdAt
      }))
    ).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 10);

    // Low stock alerts (products with less than 5 in stock - mock data)
    const lowStockAlerts = supplier.products.filter(() => Math.random() < 0.3).map(product => ({
      id: product.id,
      name: product.name,
      currentStock: Math.floor(Math.random() * 5),
      minStock: 5
    }));

    res.json({
      success: true,
      data: {
        supplier: {
          id: supplier.id,
          name: supplier.user.name,
          companyName: supplier.companyName,
          email: supplier.user.email,
          phoneNumber: supplier.user.phoneNumber
        },
        statistics: {
          totalProducts,
          totalOrders,
          pendingOrders,
          totalRevenue
        },
        recentOrders,
        lowStockAlerts
      }
    });
  } catch (error) {
    console.error('Get supplier dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch dashboard data'
    });
  }
});

// Get supplier profile
router.get('/profile', authenticateToken, authorizeRoles(['SUPPLIER']), async (req, res) => {
  try {
    const supplier = await prisma.supplier.findUnique({
      where: { userId: req.user.id },
      include: {
        user: true
      }
    });

    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: 'Supplier profile not found'
      });
    }

    res.json({
      success: true,
      data: {
        id: supplier.id,
        name: supplier.user.name,
        email: supplier.user.email,
        phoneNumber: supplier.user.phoneNumber,
        address: supplier.user.address,
        companyName: supplier.companyName,
        businessLicense: supplier.businessLicense,
        createdAt: supplier.createdAt
      }
    });
  } catch (error) {
    console.error('Get supplier profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch profile'
    });
  }
});

// Update supplier profile
router.put('/profile', authenticateToken, authorizeRoles(['SUPPLIER']), async (req, res) => {
  try {
    const { error } = supplierProfileSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: error.details[0].message
      });
    }

    const { name, phoneNumber, address, companyName, businessLicense } = req.body;

    // Update user data
    const updatedUser = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        ...(name && { name }),
        ...(phoneNumber && { phoneNumber }),
        ...(address && { address })
      }
    });

    // Update supplier data
    const updatedSupplier = await prisma.supplier.update({
      where: { userId: req.user.id },
      data: {
        ...(companyName && { companyName }),
        ...(businessLicense && { businessLicense })
      },
      include: {
        user: true
      }
    });

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: {
        id: updatedSupplier.id,
        name: updatedSupplier.user.name,
        email: updatedSupplier.user.email,
        phoneNumber: updatedSupplier.user.phoneNumber,
        address: updatedSupplier.user.address,
        companyName: updatedSupplier.companyName,
        businessLicense: updatedSupplier.businessLicense
      }
    });
  } catch (error) {
    console.error('Update supplier profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update profile'
    });
  }
});

// Get supplier products
router.get('/products', authenticateToken, authorizeRoles(['SUPPLIER']), async (req, res) => {
  try {
    const supplier = await prisma.supplier.findUnique({
      where: { userId: req.user.id }
    });

    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: 'Supplier not found'
      });
    }

    const products = await prisma.product.findMany({
      where: { supplierId: supplier.id },
      include: {
        orderItems: {
          include: {
            order: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    // Add statistics to each product
    const productsWithStats = products.map(product => ({
      id: product.id,
      name: product.name,
      description: product.description,
      price: product.price,
      imageUrl: product.imageUrl,
      createdAt: product.createdAt,
      updatedAt: product.updatedAt,
      totalOrders: product.orderItems.length,
      totalRevenue: product.orderItems.reduce((sum, item) => sum + item.totalPrice, 0),
      currentStock: Math.floor(Math.random() * 50) + 1 // Mock stock data
    }));

    res.json({
      success: true,
      data: productsWithStats
    });
  } catch (error) {
    console.error('Get supplier products error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch products'
    });
  }
});

// Add new product
router.post('/products', authenticateToken, authorizeRoles(['SUPPLIER']), async (req, res) => {
  try {
    const { error } = productSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: error.details[0].message
      });
    }

    const supplier = await prisma.supplier.findUnique({
      where: { userId: req.user.id }
    });

    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: 'Supplier not found'
      });
    }

    const { name, description, price, imageUrl } = req.body;

    const product = await prisma.product.create({
      data: {
        name,
        description,
        price,
        imageUrl,
        supplierId: supplier.id
      }
    });

    res.status(201).json({
      success: true,
      message: 'Product added successfully',
      data: product
    });
  } catch (error) {
    console.error('Add product error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add product'
    });
  }
});

// Update product
router.put('/products/:productId', authenticateToken, authorizeRoles(['SUPPLIER']), async (req, res) => {
  try {
    const { error } = productSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: error.details[0].message
      });
    }

    const { productId } = req.params;
    const { name, description, price, imageUrl } = req.body;

    const supplier = await prisma.supplier.findUnique({
      where: { userId: req.user.id }
    });

    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: 'Supplier not found'
      });
    }

    // Check if product belongs to supplier
    const existingProduct = await prisma.product.findFirst({
      where: {
        id: productId,
        supplierId: supplier.id
      }
    });

    if (!existingProduct) {
      return res.status(404).json({
        success: false,
        message: 'Product not found or access denied'
      });
    }

    const updatedProduct = await prisma.product.update({
      where: { id: productId },
      data: {
        name,
        description,
        price,
        imageUrl
      }
    });

    res.json({
      success: true,
      message: 'Product updated successfully',
      data: updatedProduct
    });
  } catch (error) {
    console.error('Update product error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update product'
    });
  }
});

// Delete product
router.delete('/products/:productId', authenticateToken, authorizeRoles(['SUPPLIER']), async (req, res) => {
  try {
    const { productId } = req.params;

    const supplier = await prisma.supplier.findUnique({
      where: { userId: req.user.id }
    });

    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: 'Supplier not found'
      });
    }

    // Check if product belongs to supplier
    const existingProduct = await prisma.product.findFirst({
      where: {
        id: productId,
        supplierId: supplier.id
      }
    });

    if (!existingProduct) {
      return res.status(404).json({
        success: false,
        message: 'Product not found or access denied'
      });
    }

    await prisma.product.delete({
      where: { id: productId }
    });

    res.json({
      success: true,
      message: 'Product deleted successfully'
    });
  } catch (error) {
    console.error('Delete product error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete product'
    });
  }
});

// Get supplier orders
router.get('/orders', authenticateToken, authorizeRoles(['SUPPLIER']), async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const skip = (page - 1) * limit;

    const supplier = await prisma.supplier.findUnique({
      where: { userId: req.user.id },
      include: {
        products: {
          include: {
            orderItems: {
              include: {
                order: {
                  include: {
                    customer: {
                      include: {
                        user: true
                      }
                    },
                    deliveryAgent: {
                      include: {
                        user: true
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    });

    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: 'Supplier not found'
      });
    }

    // Get all orders for supplier's products
    let orders = supplier.products.flatMap(product => 
      product.orderItems.map(item => ({
        id: item.order.id,
        productName: product.name,
        productId: product.id,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        totalPrice: item.totalPrice,
        orderStatus: item.order.orderStatus,
        deliveryAddress: item.order.deliveryAddress,
        notes: item.order.notes,
        customerName: item.order.customer.user.name,
        customerPhone: item.order.customer.user.phoneNumber,
        deliveryAgentName: item.order.deliveryAgent?.user.name || null,
        createdAt: item.order.createdAt,
        updatedAt: item.order.updatedAt
      }))
    );

    // Filter by status if provided
    if (status) {
      orders = orders.filter(order => order.orderStatus === status);
    }

    // Sort by creation date (newest first)
    orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    // Pagination
    const total = orders.length;
    const paginatedOrders = orders.slice(skip, skip + parseInt(limit));

    res.json({
      success: true,
      data: {
        orders: paginatedOrders,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get supplier orders error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch orders'
    });
  }
});

// Get supplier reports
router.get('/reports', authenticateToken, authorizeRoles(['SUPPLIER']), async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    const supplier = await prisma.supplier.findUnique({
      where: { userId: req.user.id },
      include: {
        products: {
          include: {
            orderItems: {
              include: {
                order: true
              }
            }
          }
        }
      }
    });

    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: 'Supplier not found'
      });
    }

    // Filter orders by date range if provided
    let orderItems = supplier.products.flatMap(product => product.orderItems);
    
    if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);
      orderItems = orderItems.filter(item => {
        const orderDate = new Date(item.order.createdAt);
        return orderDate >= start && orderDate <= end;
      });
    }

    // Calculate financial overview
    const totalRevenue = orderItems.reduce((sum, item) => sum + item.totalPrice, 0);
    const totalOrders = orderItems.length;
    const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

    // Monthly revenue data for charts (last 6 months)
    const monthlyRevenue = [];
    for (let i = 5; i >= 0; i--) {
      const date = new Date();
      date.setMonth(date.getMonth() - i);
      const monthStart = new Date(date.getFullYear(), date.getMonth(), 1);
      const monthEnd = new Date(date.getFullYear(), date.getMonth() + 1, 0);
      
      const monthRevenue = orderItems
        .filter(item => {
          const orderDate = new Date(item.order.createdAt);
          return orderDate >= monthStart && orderDate <= monthEnd;
        })
        .reduce((sum, item) => sum + item.totalPrice, 0);
      
      monthlyRevenue.push({
        month: date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
        revenue: monthRevenue
      });
    }

    // Top selling products
    const productSales = {};
    orderItems.forEach(item => {
      const product = supplier.products.find(p => p.orderItems.some(oi => oi.id === item.id));
      if (product) {
        if (!productSales[product.id]) {
          productSales[product.id] = {
            name: product.name,
            totalQuantity: 0,
            totalRevenue: 0
          };
        }
        productSales[product.id].totalQuantity += item.quantity;
        productSales[product.id].totalRevenue += item.totalPrice;
      }
    });

    const topProducts = Object.values(productSales)
      .sort((a, b) => b.totalRevenue - a.totalRevenue)
      .slice(0, 5);

    res.json({
      success: true,
      data: {
        summary: {
          totalRevenue,
          totalOrders,
          averageOrderValue,
          totalProducts: supplier.products.length
        },
        monthlyRevenue,
        topProducts,
        dateRange: {
          startDate: startDate || null,
          endDate: endDate || null
        }
      }
    });
  } catch (error) {
    console.error('Get supplier reports error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch reports'
    });
  }
});

module.exports = router;
