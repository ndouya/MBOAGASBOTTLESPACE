const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Joi = require('joi');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();
const { AppError } = require('../middleware/errorHandler');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Validation schemas
const registerSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
  name: Joi.string().min(2).required(),
  phoneNumber: Joi.string().required(),
  userType: Joi.string().valid('CUSTOMER', 'ADMIN', 'SUPPLIER', 'DELIVERY_AGENT').required(),
  // Additional fields based on user type
  address: Joi.string().when('userType', { is: 'CUSTOMER', then: Joi.optional() }),
  latitude: Joi.number().when('userType', { is: 'CUSTOMER', then: Joi.optional() }),
  longitude: Joi.number().when('userType', { is: 'CUSTOMER', then: Joi.optional() }),
  companyName: Joi.string().when('userType', { is: 'SUPPLIER', then: Joi.required() }),
  businessLicense: Joi.string().when('userType', { is: 'SUPPLIER', then: Joi.optional() })
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required()
});

// Generate JWT token
const generateToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d'
  });
};

// Register user - implements register() method from UML
router.post('/register', async (req, res, next) => {
  try {
    const { error, value } = registerSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        details: error.details
      });
    }

    const { email, password, name, phoneNumber, userType, address, latitude, longitude, companyName, businessLicense } = value;

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email }
    });

    if (existingUser) {
      throw new AppError('User with this email already exists', 409);
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create user with profile based on type
    const userData = {
      email,
      password: hashedPassword,
      name,
      phoneNumber,
      userType,
      // Address belongs to User model
      ...(userType === 'CUSTOMER' && address ? { address } : {})
    };

    let user;

    // Use transaction to create user and profile
    await prisma.$transaction(async (tx) => {
      user = await tx.user.create({
        data: userData
      });

      // Create specific profile based on user type
      switch (userType) {
        case 'CUSTOMER':
          await tx.customer.create({
            data: {
              userId: user.id,
              latitude: latitude || null,
              longitude: longitude || null
            }
          });
          break;

        case 'SUPPLIER':
          await tx.supplier.create({
            data: {
              userId: user.id,
              companyName: companyName,
              businessLicense: businessLicense || null
            }
          });
          break;

        case 'ADMIN':
          await tx.admin.create({
            data: {
              userId: user.id
            }
          });
          break;

        case 'DELIVERY_AGENT':
          await tx.deliveryAgent.create({
            data: {
              userId: user.id
            }
          });
          break;
      }
    });

    // Generate token
    const token = generateToken(user.id);

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          phoneNumber: user.phoneNumber,
          userType: user.userType
        },
        token
      }
    });

  } catch (error) {
    next(error);
  }
});

// Login user - implements login() method from UML
router.post('/login', async (req, res, next) => {
  try {
    const { error, value } = loginSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        details: error.details
      });
    }

    const { email, password } = value;

    // Find user with profile data
    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        customer: true,
        admin: true,
        supplier: true,
        deliveryAgent: true
      }
    });

    if (!user) {
      throw new AppError('Invalid email or password', 401);
    }

    // Check password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw new AppError('Invalid email or password', 401);
    }

    // Generate token
    const token = generateToken(user.id);

    // Prepare user data based on type
    let profileData = {};
    switch (user.userType) {
      case 'CUSTOMER':
        profileData = user.customer;
        break;
      case 'SUPPLIER':
        profileData = user.supplier;
        break;
      case 'ADMIN':
        profileData = user.admin;
        break;
      case 'DELIVERY_AGENT':
        profileData = user.deliveryAgent;
        break;
    }

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          phoneNumber: user.phoneNumber,
          userType: user.userType,
          profile: profileData
        },
        token
      }
    });

  } catch (error) {
    next(error);
  }
});

// Get current user profile
router.get('/me', authenticateToken, async (req, res, next) => {
  try {
    const user = req.user;

    // Get profile data based on user type
    let profileData = {};
    switch (user.userType) {
      case 'CUSTOMER':
        profileData = user.customer;
        break;
      case 'SUPPLIER':
        profileData = user.supplier;
        break;
      case 'ADMIN':
        profileData = user.admin;
        break;
      case 'DELIVERY_AGENT':
        profileData = user.deliveryAgent;
        break;
    }

    res.json({
      success: true,
      data: {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          phoneNumber: user.phoneNumber,
          userType: user.userType,
          profile: profileData,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt
        }
      }
    });

  } catch (error) {
    next(error);
  }
});

// Update user profile - implements updateProfile() method from UML
router.put('/profile', authenticateToken, async (req, res, next) => {
  try {
    const userId = req.user.id;
    const userType = req.user.userType;
    
    // Define validation schema based on user type
    let updateSchema;
    switch (userType) {
      case 'CUSTOMER':
        updateSchema = Joi.object({
          name: Joi.string().min(2).optional(),
          phoneNumber: Joi.string().optional(),
          address: Joi.string().optional(),
          latitude: Joi.number().optional(),
          longitude: Joi.number().optional()
        });
        break;
      case 'SUPPLIER':
        updateSchema = Joi.object({
          name: Joi.string().min(2).optional(),
          phoneNumber: Joi.string().optional(),
          contactPerson: Joi.string().optional()
        });
        break;
      default:
        updateSchema = Joi.object({
          name: Joi.string().min(2).optional(),
          phoneNumber: Joi.string().optional()
        });
    }

    const { error, value } = updateSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        details: error.details
      });
    }

    const { name, phoneNumber, address, latitude, longitude, contactPerson } = value;

    // Update user and profile in transaction
    const updatedUser = await prisma.$transaction(async (tx) => {
      // Update base user data
      const userUpdateData = {};
      if (name) userUpdateData.name = name;
      if (phoneNumber) userUpdateData.phoneNumber = phoneNumber;

      const user = await tx.user.update({
        where: { id: userId },
        data: userUpdateData,
        include: {
          customer: true,
          admin: true,
          supplier: true,
          deliveryAgent: true
        }
      });

      // Update profile based on user type
      switch (userType) {
        case 'CUSTOMER':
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
          break;

        case 'SUPPLIER':
          if (contactPerson !== undefined) {
            await tx.supplier.update({
              where: { userId },
              data: { contactPerson }
            });
          }
          break;
      }

      return user;
    });

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: {
        user: {
          id: updatedUser.id,
          email: updatedUser.email,
          name: updatedUser.name,
          phoneNumber: updatedUser.phoneNumber,
          userType: updatedUser.userType,
          profile: updatedUser[userType.toLowerCase()],
          updatedAt: updatedUser.updatedAt
        }
      }
    });

  } catch (error) {
    next(error);
  }
});

// Change password
router.put('/change-password', authenticateToken, async (req, res, next) => {
  try {
    const changePasswordSchema = Joi.object({
      currentPassword: Joi.string().required(),
      newPassword: Joi.string().min(6).required()
    });

    const { error, value } = changePasswordSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        details: error.details
      });
    }

    const { currentPassword, newPassword } = value;
    const userId = req.user.id;

    // Get current user
    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    // Verify current password
    const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.password);
    if (!isCurrentPasswordValid) {
      throw new AppError('Current password is incorrect', 400);
    }

    // Hash new password
    const hashedNewPassword = await bcrypt.hash(newPassword, 12);

    // Update password
    await prisma.user.update({
      where: { id: userId },
      data: { password: hashedNewPassword }
    });

    res.json({
      success: true,
      message: 'Password changed successfully'
    });

  } catch (error) {
    next(error);
  }
});

// Logout (client-side token removal, but we can track it server-side if needed)
router.post('/logout', authenticateToken, (req, res) => {
  res.json({
    success: true,
    message: 'Logged out successfully'
  });
});

module.exports = router;
