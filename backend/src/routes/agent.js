const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const Joi = require('joi');

const router = express.Router();
const prisma = new PrismaClient();

// Validation schemas
const agentProfileSchema = Joi.object({
  name: Joi.string().min(2).max(100),
  phoneNumber: Joi.string().pattern(/^[0-9+\-\s()]+$/),
  address: Joi.string().max(500),
  vehicleInfo: Joi.string().max(200),
  licenseNumber: Joi.string().max(50)
});

const locationUpdateSchema = Joi.object({
  latitude: Joi.number().min(-90).max(90).required(),
  longitude: Joi.number().min(-180).max(180).required()
});

// Get agent dashboard data
router.get('/dashboard', authenticateToken, authorizeRoles(['DELIVERY_AGENT']), async (req, res) => {
  try {
    const agent = await prisma.deliveryAgent.findUnique({
      where: { userId: req.user.id },
      include: {
        user: true,
        orders: {
          include: {
            customer: {
              include: {
                user: true
              }
            },
            orderItems: {
              include: {
                product: true
              }
            }
          },
          orderBy: { createdAt: 'desc' }
        }
      }
    });

    if (!agent) {
      return res.status(404).json({
        success: false,
        message: 'Delivery agent profile not found'
      });
    }

    // Calculate statistics
    const totalDeliveries = agent.orders.filter(order => order.orderStatus === 'DELIVERED').length;
    const pendingDeliveries = agent.orders.filter(order => 
      ['CONFIRMED', 'PREPARING', 'OUT_FOR_DELIVERY'].includes(order.orderStatus)
    ).length;
    
    const totalEarnings = agent.orders
      .filter(order => order.orderStatus === 'DELIVERED')
      .reduce((sum, order) => sum + (order.totalPrice * 0.1), 0); // 10% commission

    const todayDeliveries = agent.orders.filter(order => {
      const today = new Date();
      const orderDate = new Date(order.createdAt);
      return orderDate.toDateString() === today.toDateString();
    }).length;

    // Recent orders
    const recentOrders = agent.orders.slice(0, 5).map(order => ({
      id: order.id,
      customerName: order.customer.user.name,
      customerPhone: order.customer.user.phoneNumber,
      deliveryAddress: order.deliveryAddress,
      totalPrice: order.totalPrice,
      commission: order.totalPrice * 0.1,
      status: order.orderStatus,
      items: order.orderItems.map(item => ({
        productName: item.product.name,
        quantity: item.quantity
      })),
      createdAt: order.createdAt
    }));

    // Available jobs (unassigned orders)
    const availableJobs = await prisma.order.findMany({
      where: {
        deliveryAgentId: null,
        orderStatus: 'CONFIRMED'
      },
      include: {
        customer: {
          include: {
            user: true
          }
        },
        orderItems: {
          include: {
            product: true
          }
        }
      },
      take: 10,
      orderBy: { createdAt: 'desc' }
    });

    const formattedAvailableJobs = availableJobs.map(order => ({
      id: order.id,
      customerName: order.customer.user.name,
      deliveryAddress: order.deliveryAddress,
      totalPrice: order.totalPrice,
      commission: order.totalPrice * 0.1,
      items: order.orderItems.map(item => ({
        productName: item.product.name,
        quantity: item.quantity
      })),
      createdAt: order.createdAt
    }));

    res.json({
      success: true,
      data: {
        agent: {
          id: agent.id,
          name: agent.user.name,
          email: agent.user.email,
          phoneNumber: agent.user.phoneNumber,
          isActive: agent.isActive,
          isAvailable: agent.isAvailable,
          vehicleInfo: agent.vehicleInfo
        },
        statistics: {
          totalDeliveries,
          pendingDeliveries,
          totalEarnings,
          todayDeliveries
        },
        recentOrders,
        availableJobs: formattedAvailableJobs
      }
    });
  } catch (error) {
    console.error('Get agent dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch dashboard data'
    });
  }
});

// Get agent profile
router.get('/profile', authenticateToken, authorizeRoles(['DELIVERY_AGENT']), async (req, res) => {
  try {
    const agent = await prisma.deliveryAgent.findUnique({
      where: { userId: req.user.id },
      include: {
        user: true
      }
    });

    if (!agent) {
      return res.status(404).json({
        success: false,
        message: 'Delivery agent profile not found'
      });
    }

    res.json({
      success: true,
      data: {
        id: agent.id,
        name: agent.user.name,
        email: agent.user.email,
        phoneNumber: agent.user.phoneNumber,
        address: agent.user.address,
        vehicleInfo: agent.vehicleInfo,
        licenseNumber: agent.licenseNumber,
        isActive: agent.isActive,
        isAvailable: agent.isAvailable,
        currentLatitude: agent.currentLatitude,
        currentLongitude: agent.currentLongitude,
        lastLocationUpdate: agent.lastLocationUpdate,
        createdAt: agent.createdAt
      }
    });
  } catch (error) {
    console.error('Get agent profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch profile'
    });
  }
});

// Update agent profile
router.put('/profile', authenticateToken, authorizeRoles(['DELIVERY_AGENT']), async (req, res) => {
  try {
    const { error } = agentProfileSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: error.details[0].message
      });
    }

    const { name, phoneNumber, address, vehicleInfo, licenseNumber } = req.body;

    // Update user data
    await prisma.user.update({
      where: { id: req.user.id },
      data: {
        ...(name && { name }),
        ...(phoneNumber && { phoneNumber }),
        ...(address && { address })
      }
    });

    // Update agent data
    const updatedAgent = await prisma.deliveryAgent.update({
      where: { userId: req.user.id },
      data: {
        ...(vehicleInfo && { vehicleInfo }),
        ...(licenseNumber && { licenseNumber })
      },
      include: {
        user: true
      }
    });

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: {
        id: updatedAgent.id,
        name: updatedAgent.user.name,
        email: updatedAgent.user.email,
        phoneNumber: updatedAgent.user.phoneNumber,
        address: updatedAgent.user.address,
        vehicleInfo: updatedAgent.vehicleInfo,
        licenseNumber: updatedAgent.licenseNumber
      }
    });
  } catch (error) {
    console.error('Update agent profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update profile'
    });
  }
});

// Update availability status
router.put('/availability', authenticateToken, authorizeRoles(['DELIVERY_AGENT']), async (req, res) => {
  try {
    const { isAvailable } = req.body;

    if (typeof isAvailable !== 'boolean') {
      return res.status(400).json({
        success: false,
        message: 'isAvailable must be a boolean value'
      });
    }

    const updatedAgent = await prisma.deliveryAgent.update({
      where: { userId: req.user.id },
      data: { isAvailable }
    });

    res.json({
      success: true,
      message: `Availability updated to ${isAvailable ? 'available' : 'unavailable'}`,
      data: {
        isAvailable: updatedAgent.isAvailable
      }
    });
  } catch (error) {
    console.error('Update availability error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update availability'
    });
  }
});

// Accept a delivery job
router.post('/jobs/:orderId/accept', authenticateToken, authorizeRoles(['DELIVERY_AGENT']), async (req, res) => {
  try {
    const { orderId } = req.params;

    const agent = await prisma.deliveryAgent.findUnique({
      where: { userId: req.user.id }
    });

    if (!agent) {
      return res.status(404).json({
        success: false,
        message: 'Delivery agent not found'
      });
    }

    if (!agent.isAvailable) {
      return res.status(400).json({
        success: false,
        message: 'Agent is not available for new deliveries'
      });
    }

    // Check if order exists and is available
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        customer: {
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

    if (order.deliveryAgentId) {
      return res.status(400).json({
        success: false,
        message: 'Order already assigned to another agent'
      });
    }

    if (order.orderStatus !== 'CONFIRMED') {
      return res.status(400).json({
        success: false,
        message: 'Order is not available for pickup'
      });
    }

    // Assign order to agent
    const updatedOrder = await prisma.order.update({
      where: { id: orderId },
      data: {
        deliveryAgentId: agent.id,
        orderStatus: 'PREPARING'
      },
      include: {
        customer: {
          include: {
            user: true
          }
        },
        orderItems: {
          include: {
            product: true
          }
        }
      }
    });

    res.json({
      success: true,
      message: 'Job accepted successfully',
      data: {
        orderId: updatedOrder.id,
        customerName: updatedOrder.customer.user.name,
        deliveryAddress: updatedOrder.deliveryAddress,
        totalPrice: updatedOrder.totalPrice,
        commission: updatedOrder.totalPrice * 0.1,
        status: updatedOrder.orderStatus
      }
    });
  } catch (error) {
    console.error('Accept job error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to accept job'
    });
  }
});

// Update order status
router.put('/orders/:orderId/status', authenticateToken, authorizeRoles(['DELIVERY_AGENT']), async (req, res) => {
  try {
    const { orderId } = req.params;
    const { status } = req.body;

    const validStatuses = ['PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status. Must be one of: ' + validStatuses.join(', ')
      });
    }

    const agent = await prisma.deliveryAgent.findUnique({
      where: { userId: req.user.id }
    });

    if (!agent) {
      return res.status(404).json({
        success: false,
        message: 'Delivery agent not found'
      });
    }

    // Check if order belongs to this agent
    const order = await prisma.order.findFirst({
      where: {
        id: orderId,
        deliveryAgentId: agent.id
      }
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found or not assigned to you'
      });
    }

    const updatedOrder = await prisma.order.update({
      where: { id: orderId },
      data: { orderStatus: status }
    });

    res.json({
      success: true,
      message: `Order status updated to ${status}`,
      data: {
        orderId: updatedOrder.id,
        status: updatedOrder.orderStatus
      }
    });
  } catch (error) {
    console.error('Update order status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update order status'
    });
  }
});

// Get agent's assigned orders
router.get('/orders', authenticateToken, authorizeRoles(['DELIVERY_AGENT']), async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const skip = (page - 1) * limit;

    const agent = await prisma.deliveryAgent.findUnique({
      where: { userId: req.user.id }
    });

    if (!agent) {
      return res.status(404).json({
        success: false,
        message: 'Delivery agent not found'
      });
    }

    const whereClause = {
      deliveryAgentId: agent.id,
      ...(status && { orderStatus: status })
    };

    const orders = await prisma.order.findMany({
      where: whereClause,
      include: {
        customer: {
          include: {
            user: true
          }
        },
        orderItems: {
          include: {
            product: true
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: parseInt(limit)
    });

    const total = await prisma.order.count({ where: whereClause });

    const formattedOrders = orders.map(order => ({
      id: order.id,
      customerName: order.customer.user.name,
      customerPhone: order.customer.user.phoneNumber,
      deliveryAddress: order.deliveryAddress,
      totalPrice: order.totalPrice,
      commission: order.totalPrice * 0.1,
      status: order.orderStatus,
      notes: order.notes,
      items: order.orderItems.map(item => ({
        productName: item.product.name,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        totalPrice: item.totalPrice
      })),
      createdAt: order.createdAt,
      updatedAt: order.updatedAt
    }));

    res.json({
      success: true,
      data: {
        orders: formattedOrders,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get agent orders error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch orders'
    });
  }
});

// Get available jobs
router.get('/jobs/available', authenticateToken, authorizeRoles(['DELIVERY_AGENT']), async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const skip = (page - 1) * limit;

    const availableJobs = await prisma.order.findMany({
      where: {
        deliveryAgentId: null,
        orderStatus: 'CONFIRMED'
      },
      include: {
        customer: {
          include: {
            user: true
          }
        },
        orderItems: {
          include: {
            product: true
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: parseInt(limit)
    });

    const total = await prisma.order.count({
      where: {
        deliveryAgentId: null,
        orderStatus: 'CONFIRMED'
      }
    });

    const formattedJobs = availableJobs.map(order => ({
      id: order.id,
      customerName: order.customer.user.name,
      deliveryAddress: order.deliveryAddress,
      totalPrice: order.totalPrice,
      commission: order.totalPrice * 0.1,
      items: order.orderItems.map(item => ({
        productName: item.product.name,
        quantity: item.quantity
      })),
      createdAt: order.createdAt
    }));

    res.json({
      success: true,
      data: {
        jobs: formattedJobs,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get available jobs error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch available jobs'
    });
  }
});

// Get earnings report
router.get('/earnings', authenticateToken, authorizeRoles(['DELIVERY_AGENT']), async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    const agent = await prisma.deliveryAgent.findUnique({
      where: { userId: req.user.id },
      include: {
        orders: {
          where: {
            orderStatus: 'DELIVERED',
            ...(startDate && endDate && {
              createdAt: {
                gte: new Date(startDate),
                lte: new Date(endDate)
              }
            })
          }
        }
      }
    });

    if (!agent) {
      return res.status(404).json({
        success: false,
        message: 'Delivery agent not found'
      });
    }

    const totalEarnings = agent.orders.reduce((sum, order) => sum + (order.totalPrice * 0.1), 0);
    const totalDeliveries = agent.orders.length;
    const averageEarningsPerDelivery = totalDeliveries > 0 ? totalEarnings / totalDeliveries : 0;

    // Daily earnings for the last 7 days
    const dailyEarnings = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dayStart = new Date(date.getFullYear(), date.getMonth(), date.getDate());
      const dayEnd = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
      
      const dayOrders = agent.orders.filter(order => {
        const orderDate = new Date(order.createdAt);
        return orderDate >= dayStart && orderDate < dayEnd;
      });
      
      const dayEarnings = dayOrders.reduce((sum, order) => sum + (order.totalPrice * 0.1), 0);
      
      dailyEarnings.push({
        date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        earnings: dayEarnings,
        deliveries: dayOrders.length
      });
    }

    res.json({
      success: true,
      data: {
        summary: {
          totalEarnings,
          totalDeliveries,
          averageEarningsPerDelivery,
          commissionRate: 0.1
        },
        dailyEarnings,
        dateRange: {
          startDate: startDate || null,
          endDate: endDate || null
        }
      }
    });
  } catch (error) {
    console.error('Get earnings error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch earnings data'
    });
  }
});

module.exports = router;
