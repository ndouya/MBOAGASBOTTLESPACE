const express = require('express');
const Joi = require('joi');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');

const router = express.Router();

// Validation schemas
const createNotificationSchema = Joi.object({
  userId: Joi.string().required(),
  message: Joi.string().required(),
  type: Joi.string().valid('INFO', 'WARNING', 'ERROR', 'SUCCESS').optional().default('INFO')
});

const updateNotificationSchema = Joi.object({
  isRead: Joi.boolean().optional(),
  isArchived: Joi.boolean().optional()
});

// Create notification (Admin only) - implements createNotification() method from UML
router.post('/', authenticateToken, authorizeRoles('ADMIN'), async (req, res, next) => {
  try {
    const { error, value } = createNotificationSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        details: error.details
      });
    }

    const { userId, message, type } = value;

    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user) {
      throw new AppError('User not found', 404);
    }

    const notification = await prisma.notification.create({
      data: {
        userId,
        message,
        type,
        isRead: false,
        isArchived: false
      },
      include: {
        user: {
          select: {
            name: true,
            email: true
          }
        }
      }
    });

    res.status(201).json({
      success: true,
      message: 'Notification created successfully',
      data: { notification }
    });

  } catch (error) {
    next(error);
  }
});

// Get notifications for authenticated user - implements viewNotifications() method from UML
router.get('/', authenticateToken, async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 20,
      isRead,
      isArchived = false,
      type
    } = req.query;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const userId = req.user.id;

    let whereClause = { 
      userId,
      isArchived: isArchived === 'true'
    };

    if (isRead !== undefined) {
      whereClause.isRead = isRead === 'true';
    }

    if (type) {
      whereClause.type = type;
    }

    const [notifications, total, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where: whereClause,
        orderBy: { createdAt: 'desc' },
        skip,
        take: parseInt(limit)
      }),
      prisma.notification.count({ where: whereClause }),
      prisma.notification.count({
        where: {
          userId,
          isRead: false,
          isArchived: false
        }
      })
    ]);

    res.json({
      success: true,
      data: {
        notifications,
        unreadCount,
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

// Get single notification
router.get('/:id', authenticateToken, async (req, res, next) => {
  try {
    const { id } = req.params;

    const notification = await prisma.notification.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            name: true,
            email: true
          }
        }
      }
    });

    if (!notification) {
      throw new AppError('Notification not found', 404);
    }

    // Check authorization
    if (req.user.userType !== 'ADMIN' && notification.userId !== req.user.id) {
      throw new AppError('Unauthorized access to notification', 403);
    }

    res.json({
      success: true,
      data: { notification }
    });

  } catch (error) {
    next(error);
  }
});

// Mark notification as read/unread - implements markAsRead() method from UML
router.patch('/:id/read', authenticateToken, async (req, res, next) => {
  try {
    const { id } = req.params;
    const readSchema = Joi.object({
      isRead: Joi.boolean().required()
    });

    const { error, value } = readSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        details: error.details
      });
    }

    const { isRead } = value;

    const notification = await prisma.notification.findUnique({
      where: { id }
    });

    if (!notification) {
      throw new AppError('Notification not found', 404);
    }

    // Check authorization
    if (notification.userId !== req.user.id) {
      throw new AppError('Unauthorized to update this notification', 403);
    }

    const updatedNotification = await prisma.notification.update({
      where: { id },
      data: { isRead }
    });

    res.json({
      success: true,
      message: `Notification marked as ${isRead ? 'read' : 'unread'}`,
      data: { notification: updatedNotification }
    });

  } catch (error) {
    next(error);
  }
});

// Mark all notifications as read
router.patch('/mark-all/read', authenticateToken, async (req, res, next) => {
  try {
    const userId = req.user.id;

    const result = await prisma.notification.updateMany({
      where: {
        userId,
        isRead: false,
        isArchived: false
      },
      data: { isRead: true }
    });

    res.json({
      success: true,
      message: `${result.count} notifications marked as read`
    });

  } catch (error) {
    next(error);
  }
});

// Archive/Unarchive notification - implements archiveNotification() method from UML
router.patch('/:id/archive', authenticateToken, async (req, res, next) => {
  try {
    const { id } = req.params;
    const archiveSchema = Joi.object({
      isArchived: Joi.boolean().required()
    });

    const { error, value } = archiveSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        details: error.details
      });
    }

    const { isArchived } = value;

    const notification = await prisma.notification.findUnique({
      where: { id }
    });

    if (!notification) {
      throw new AppError('Notification not found', 404);
    }

    // Check authorization
    if (notification.userId !== req.user.id) {
      throw new AppError('Unauthorized to update this notification', 403);
    }

    const updatedNotification = await prisma.notification.update({
      where: { id },
      data: { isArchived }
    });

    res.json({
      success: true,
      message: `Notification ${isArchived ? 'archived' : 'unarchived'}`,
      data: { notification: updatedNotification }
    });

  } catch (error) {
    next(error);
  }
});

// Delete notification - implements deleteNotification() method from UML
router.delete('/:id', authenticateToken, async (req, res, next) => {
  try {
    const { id } = req.params;

    const notification = await prisma.notification.findUnique({
      where: { id }
    });

    if (!notification) {
      throw new AppError('Notification not found', 404);
    }

    // Check authorization (user can delete their own, admin can delete any)
    if (req.user.userType !== 'ADMIN' && notification.userId !== req.user.id) {
      throw new AppError('Unauthorized to delete this notification', 403);
    }

    await prisma.notification.delete({
      where: { id }
    });

    res.json({
      success: true,
      message: 'Notification deleted successfully'
    });

  } catch (error) {
    next(error);
  }
});

// Delete all notifications for user
router.delete('/all/clear', authenticateToken, async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { archived = false } = req.query;

    let whereClause = { userId };
    
    if (archived === 'true') {
      whereClause.isArchived = true;
    }

    const result = await prisma.notification.deleteMany({
      where: whereClause
    });

    res.json({
      success: true,
      message: `${result.count} notifications deleted`
    });

  } catch (error) {
    next(error);
  }
});

// Send bulk notifications (Admin only)
router.post('/bulk', authenticateToken, authorizeRoles('ADMIN'), async (req, res, next) => {
  try {
    const bulkSchema = Joi.object({
      userIds: Joi.array().items(Joi.string()).min(1).required(),
      message: Joi.string().required(),
      type: Joi.string().valid('INFO', 'WARNING', 'ERROR', 'SUCCESS').optional().default('INFO')
    });

    const { error, value } = bulkSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        details: error.details
      });
    }

    const { userIds, message, type } = value;

    // Verify all users exist
    const users = await prisma.user.findMany({
      where: {
        id: { in: userIds }
      },
      select: { id: true }
    });

    if (users.length !== userIds.length) {
      throw new AppError('One or more users not found', 404);
    }

    // Create notifications for all users
    const notifications = await prisma.notification.createMany({
      data: userIds.map(userId => ({
        userId,
        message,
        type,
        isRead: false,
        isArchived: false
      }))
    });

    res.status(201).json({
      success: true,
      message: `${notifications.count} notifications sent successfully`
    });

  } catch (error) {
    next(error);
  }
});

// Send notification to all users of a specific type
router.post('/broadcast/:userType', authenticateToken, authorizeRoles('ADMIN'), async (req, res, next) => {
  try {
    const { userType } = req.params;
    const broadcastSchema = Joi.object({
      message: Joi.string().required(),
      type: Joi.string().valid('INFO', 'WARNING', 'ERROR', 'SUCCESS').optional().default('INFO')
    });

    const { error, value } = broadcastSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        details: error.details
      });
    }

    const { message, type } = value;

    // Validate user type
    const validUserTypes = ['CUSTOMER', 'SUPPLIER', 'DELIVERY_AGENT', 'ADMIN'];
    if (!validUserTypes.includes(userType)) {
      throw new AppError('Invalid user type', 400);
    }

    // Get all active users of the specified type
    const users = await prisma.user.findMany({
      where: {
        userType: userType,
        isActive: true
      },
      select: { id: true }
    });

    if (users.length === 0) {
      return res.json({
        success: true,
        message: `No active ${userType.toLowerCase()}s found`
      });
    }

    // Create notifications for all users
    const notifications = await prisma.notification.createMany({
      data: users.map(user => ({
        userId: user.id,
        message,
        type,
        isRead: false,
        isArchived: false
      }))
    });

    res.status(201).json({
      success: true,
      message: `Broadcast sent to ${notifications.count} ${userType.toLowerCase()}s`
    });

  } catch (error) {
    next(error);
  }
});

// Get notification statistics (Admin only)
router.get('/stats/overview', authenticateToken, authorizeRoles('ADMIN'), async (req, res, next) => {
  try {
    const [
      totalNotifications,
      unreadNotifications,
      archivedNotifications,
      notificationsByType,
      recentNotifications
    ] = await Promise.all([
      prisma.notification.count(),
      prisma.notification.count({ where: { isRead: false } }),
      prisma.notification.count({ where: { isArchived: true } }),
      prisma.notification.groupBy({
        by: ['type'],
        _count: { type: true }
      }),
      prisma.notification.findMany({
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: {
          user: {
            select: {
              name: true,
              userType: true
            }
          }
        }
      })
    ]);

    const typeStats = notificationsByType.reduce((acc, item) => {
      acc[item.type] = item._count.type;
      return acc;
    }, {});

    res.json({
      success: true,
      data: {
        totalNotifications,
        unreadNotifications,
        archivedNotifications,
        notificationsByType: typeStats,
        recentNotifications
      }
    });

  } catch (error) {
    next(error);
  }
});

module.exports = router;
