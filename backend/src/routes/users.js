const express = require('express');
const Joi = require('joi');
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');

const router = express.Router();

// Validation schemas
const updateUserSchema = Joi.object({
  name: Joi.string().min(2).optional(),
  email: Joi.string().email().optional(),
  phoneNumber: Joi.string().optional(),
  address: Joi.string().optional()
});

const updatePasswordSchema = Joi.object({
  currentPassword: Joi.string().required(),
  newPassword: Joi.string().min(6).required()
});

const createUserSchema = Joi.object({
  name: Joi.string().min(2).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
  phoneNumber: Joi.string().required(),
  address: Joi.string().optional(),
  userType: Joi.string().valid('CUSTOMER', 'ADMIN', 'SUPPLIER', 'DELIVERY_AGENT').required(),
  // Profile-specific fields
  companyName: Joi.string().when('userType', { is: 'SUPPLIER', then: Joi.required() }),
  businessLicense: Joi.string().when('userType', { is: 'SUPPLIER', then: Joi.optional() }),
  vehicleInfo: Joi.string().when('userType', { is: 'DELIVERY_AGENT', then: Joi.optional() }),
  licenseNumber: Joi.string().when('userType', { is: 'DELIVERY_AGENT', then: Joi.optional() })
});

// Get all users (Admin only) - implements viewAllUsers() method from UML
router.get('/', authenticateToken, authorizeRoles('ADMIN'), async (req, res, next) => {
  try {
    const { page = 1, limit = 10, userType, search } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    let whereClause = {};

    if (userType) {
      whereClause.userType = userType;
    }

    if (search) {
      whereClause.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { phoneNumber: { contains: search, mode: 'insensitive' } }
      ];
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where: whereClause,
        select: {
          id: true,
          name: true,
          email: true,
          phoneNumber: true,
          address: true,
          userType: true,
          isActive: true,
          createdAt: true,
          customer: true,
          supplier: true,
          deliveryAgent: true,
          admin: true
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: parseInt(limit)
      }),
      prisma.user.count({ where: whereClause })
    ]);

    res.json({
      success: true,
      data: {
        users,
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

// Get user by ID - implements viewUserProfile() method from UML
router.get('/:id', authenticateToken, async (req, res, next) => {
  try {
    const { id } = req.params;

    // Check authorization - users can view their own profile, admins can view any
    if (req.user.userType !== 'ADMIN' && req.user.id !== id) {
      throw new AppError('Unauthorized access', 403);
    }

    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        phoneNumber: true,
        address: true,
        userType: true,
        isActive: true,
        createdAt: true,
        customer: true,
        supplier: true,
        deliveryAgent: true,
        admin: true
      }
    });

    if (!user) {
      throw new AppError('User not found', 404);
    }

    res.json({
      success: true,
      data: { user }
    });

  } catch (error) {
    next(error);
  }
});

// Create user (Admin only) - implements createUser() method from UML
router.post('/', authenticateToken, authorizeRoles('ADMIN'), async (req, res, next) => {
  try {
    const { error, value } = createUserSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        details: error.details
      });
    }

    const { 
      name, email, password, phoneNumber, address, userType,
      companyName, businessLicense, vehicleInfo, licenseNumber 
    } = value;

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email }
    });

    if (existingUser) {
      throw new AppError('User with this email already exists', 409);
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create user with profile in transaction
    const user = await prisma.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: {
          name,
          email,
          password: hashedPassword,
          phoneNumber,
          address,
          userType
        }
      });

      // Create type-specific profile
      switch (userType) {
        case 'CUSTOMER':
          await tx.customer.create({
            data: { userId: newUser.id }
          });
          break;
        case 'SUPPLIER':
          await tx.supplier.create({
            data: {
              userId: newUser.id,
              companyName,
              businessLicense
            }
          });
          break;
        case 'DELIVERY_AGENT':
          await tx.deliveryAgent.create({
            data: {
              userId: newUser.id,
              vehicleInfo,
              licenseNumber
            }
          });
          break;
        case 'ADMIN':
          await tx.admin.create({
            data: { userId: newUser.id }
          });
          break;
      }

      return await tx.user.findUnique({
        where: { id: newUser.id },
        select: {
          id: true,
          name: true,
          email: true,
          phoneNumber: true,
          address: true,
          userType: true,
          isActive: true,
          createdAt: true,
          customer: true,
          supplier: true,
          deliveryAgent: true,
          admin: true
        }
      });
    });

    res.status(201).json({
      success: true,
      message: 'User created successfully',
      data: { user }
    });

  } catch (error) {
    next(error);
  }
});

// Update user profile - implements updateUserProfile() method from UML
router.put('/:id', authenticateToken, async (req, res, next) => {
  try {
    const { id } = req.params;
    const { error, value } = updateUserSchema.validate(req.body);
    
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        details: error.details
      });
    }

    // Check authorization
    if (req.user.userType !== 'ADMIN' && req.user.id !== id) {
      throw new AppError('Unauthorized to update this user', 403);
    }

    const existingUser = await prisma.user.findUnique({
      where: { id }
    });

    if (!existingUser) {
      throw new AppError('User not found', 404);
    }

    // Check if email is being changed and if it's already taken
    if (value.email && value.email !== existingUser.email) {
      const emailExists = await prisma.user.findUnique({
        where: { email: value.email }
      });

      if (emailExists) {
        throw new AppError('Email already in use', 409);
      }
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: value,
      select: {
        id: true,
        name: true,
        email: true,
        phoneNumber: true,
        address: true,
        userType: true,
        isActive: true,
        createdAt: true,
        customer: true,
        supplier: true,
        deliveryAgent: true,
        admin: true
      }
    });

    res.json({
      success: true,
      message: 'User profile updated successfully',
      data: { user: updatedUser }
    });

  } catch (error) {
    next(error);
  }
});

// Update user password - implements updatePassword() method from UML
router.patch('/:id/password', authenticateToken, async (req, res, next) => {
  try {
    const { id } = req.params;
    const { error, value } = updatePasswordSchema.validate(req.body);
    
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        details: error.details
      });
    }

    // Check authorization
    if (req.user.userType !== 'ADMIN' && req.user.id !== id) {
      throw new AppError('Unauthorized to update password', 403);
    }

    const { currentPassword, newPassword } = value;

    const user = await prisma.user.findUnique({
      where: { id }
    });

    if (!user) {
      throw new AppError('User not found', 404);
    }

    // Verify current password (skip for admin updating other users)
    if (req.user.id === id) {
      const isValidPassword = await bcrypt.compare(currentPassword, user.password);
      if (!isValidPassword) {
        throw new AppError('Current password is incorrect', 400);
      }
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 12);

    await prisma.user.update({
      where: { id },
      data: { password: hashedPassword }
    });

    res.json({
      success: true,
      message: 'Password updated successfully'
    });

  } catch (error) {
    next(error);
  }
});

// Deactivate/Activate user - implements deactivateUser() method from UML
router.patch('/:id/status', authenticateToken, authorizeRoles('ADMIN'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const statusSchema = Joi.object({
      isActive: Joi.boolean().required()
    });

    const { error, value } = statusSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        details: error.details
      });
    }

    const { isActive } = value;

    const user = await prisma.user.findUnique({
      where: { id }
    });

    if (!user) {
      throw new AppError('User not found', 404);
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: { isActive },
      select: {
        id: true,
        name: true,
        email: true,
        userType: true,
        isActive: true
      }
    });

    res.json({
      success: true,
      message: `User ${isActive ? 'activated' : 'deactivated'} successfully`,
      data: { user: updatedUser }
    });

  } catch (error) {
    next(error);
  }
});

// Delete user (Admin only) - implements deleteUser() method from UML
router.delete('/:id', authenticateToken, authorizeRoles('ADMIN'), async (req, res, next) => {
  try {
    const { id } = req.params;

    const user = await prisma.user.findUnique({
      where: { id },
      include: {
        customer: {
          include: {
            orders: true
          }
        },
        supplier: {
          include: {
            products: true
          }
        }
      }
    });

    if (!user) {
      throw new AppError('User not found', 404);
    }

    // Check if user has related data that prevents deletion
    if (user.customer?.orders?.length > 0) {
      throw new AppError('Cannot delete user with existing orders', 400);
    }

    if (user.supplier?.products?.length > 0) {
      throw new AppError('Cannot delete supplier with existing products', 400);
    }

    // Delete user and related profiles (cascade delete)
    await prisma.user.delete({
      where: { id }
    });

    res.json({
      success: true,
      message: 'User deleted successfully'
    });

  } catch (error) {
    next(error);
  }
});

// Get user statistics (Admin only)
router.get('/stats/overview', authenticateToken, authorizeRoles('ADMIN'), async (req, res, next) => {
  try {
    const [
      totalUsers,
      activeUsers,
      customerCount,
      supplierCount,
      deliveryAgentCount,
      adminCount,
      recentUsers
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { isActive: true } }),
      prisma.user.count({ where: { userType: 'CUSTOMER' } }),
      prisma.user.count({ where: { userType: 'SUPPLIER' } }),
      prisma.user.count({ where: { userType: 'DELIVERY_AGENT' } }),
      prisma.user.count({ where: { userType: 'ADMIN' } }),
      prisma.user.findMany({
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: {
          id: true,
          name: true,
          email: true,
          userType: true,
          createdAt: true
        }
      })
    ]);

    res.json({
      success: true,
      data: {
        totalUsers,
        activeUsers,
        usersByType: {
          customers: customerCount,
          suppliers: supplierCount,
          deliveryAgents: deliveryAgentCount,
          admins: adminCount
        },
        recentUsers
      }
    });

  } catch (error) {
    next(error);
  }
});

// Get suppliers list (for order assignment)
router.get('/suppliers/list', authenticateToken, async (req, res, next) => {
  try {
    const suppliers = await prisma.supplier.findMany({
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phoneNumber: true,
            isActive: true
          }
        },
        products: {
          select: {
            id: true,
            name: true,
            price: true
          }
        }
      },
      where: {
        user: {
          isActive: true
        }
      }
    });

    res.json({
      success: true,
      data: { suppliers }
    });

  } catch (error) {
    next(error);
  }
});

// Get delivery agents list (for order assignment)
router.get('/delivery-agents/list', authenticateToken, authorizeRoles('ADMIN'), async (req, res, next) => {
  try {
    const deliveryAgents = await prisma.deliveryAgent.findMany({
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phoneNumber: true,
            isActive: true
          }
        }
      },
      where: {
        user: {
          isActive: true
        }
      }
    });

    res.json({
      success: true,
      data: { deliveryAgents }
    });

  } catch (error) {
    next(error);
  }
});

module.exports = router;
