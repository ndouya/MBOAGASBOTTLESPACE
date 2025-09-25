const express = require('express');
const Joi = require('joi');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');

const router = express.Router();

// Validation schemas
const createChatSchema = Joi.object({
  participantId: Joi.string().required(),
  chatType: Joi.string().valid('CUSTOMER_SUPPLIER', 'CUSTOMER_DELIVERY', 'ADMIN_USER').required(),
  initialMessage: Joi.string().optional()
});

const sendMessageSchema = Joi.object({
  content: Joi.string().required(),
  messageType: Joi.string().valid('TEXT', 'IMAGE', 'FILE').optional().default('TEXT')
});

// Create chat - implements createChat() method from UML
router.post('/', authenticateToken, async (req, res, next) => {
  try {
    const { error, value } = createChatSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        details: error.details
      });
    }

    const { participantId, chatType, initialMessage } = value;
    const userId = req.user.id;

    // Verify participant exists
    const participant = await prisma.user.findUnique({
      where: { id: participantId }
    });

    if (!participant) {
      throw new AppError('Participant not found', 404);
    }

    // Validate chat type based on user roles
    const validateChatType = () => {
      switch (chatType) {
        case 'CUSTOMER_SUPPLIER':
          return (req.user.userType === 'CUSTOMER' && participant.userType === 'SUPPLIER') ||
                 (req.user.userType === 'SUPPLIER' && participant.userType === 'CUSTOMER');
        case 'CUSTOMER_DELIVERY':
          return (req.user.userType === 'CUSTOMER' && participant.userType === 'DELIVERY_AGENT') ||
                 (req.user.userType === 'DELIVERY_AGENT' && participant.userType === 'CUSTOMER');
        case 'ADMIN_USER':
          return req.user.userType === 'ADMIN' || participant.userType === 'ADMIN';
        default:
          return false;
      }
    };

    if (!validateChatType()) {
      throw new AppError('Invalid chat type for these participants', 400);
    }

    // Check if chat already exists between these users
    const existingChat = await prisma.chat.findFirst({
      where: {
        OR: [
          { AND: [{ user1Id: userId }, { user2Id: participantId }] },
          { AND: [{ user1Id: participantId }, { user2Id: userId }] }
        ]
      }
    });

    if (existingChat) {
      return res.json({
        success: true,
        message: 'Chat already exists',
        data: { chat: existingChat }
      });
    }

    // Create chat in transaction
    const chat = await prisma.$transaction(async (tx) => {
      const newChat = await tx.chat.create({
        data: {
          user1Id: userId,
          user2Id: participantId,
          chatType,
          isActive: true
        },
        include: {
          user1: {
            select: {
              id: true,
              name: true,
              userType: true
            }
          },
          user2: {
            select: {
              id: true,
              name: true,
              userType: true
            }
          }
        }
      });

      // Send initial message if provided
      if (initialMessage) {
        await tx.message.create({
          data: {
            chatId: newChat.id,
            senderId: userId,
            content: initialMessage,
            messageType: 'TEXT',
            isRead: false
          }
        });
      }

      return newChat;
    });

    res.status(201).json({
      success: true,
      message: 'Chat created successfully',
      data: { chat }
    });

  } catch (error) {
    next(error);
  }
});

// Get user's chats - implements viewChats() method from UML
router.get('/', authenticateToken, async (req, res, next) => {
  try {
    const { page = 1, limit = 20, chatType } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const userId = req.user.id;

    let whereClause = {
      OR: [
        { user1Id: userId },
        { user2Id: userId }
      ],
      isActive: true
    };

    if (chatType) {
      whereClause.chatType = chatType;
    }

    const [chats, total] = await Promise.all([
      prisma.chat.findMany({
        where: whereClause,
        include: {
          user1: {
            select: {
              id: true,
              name: true,
              userType: true
            }
          },
          user2: {
            select: {
              id: true,
              name: true,
              userType: true
            }
          },
          messages: {
            orderBy: { createdAt: 'desc' },
            take: 1,
            select: {
              content: true,
              createdAt: true,
              senderId: true,
              isRead: true
            }
          },
          _count: {
            select: {
              messages: {
                where: {
                  senderId: { not: userId },
                  isRead: false
                }
              }
            }
          }
        },
        orderBy: { updatedAt: 'desc' },
        skip,
        take: parseInt(limit)
      }),
      prisma.chat.count({ where: whereClause })
    ]);

    // Format chats to show the other participant
    const formattedChats = chats.map(chat => ({
      ...chat,
      otherParticipant: chat.user1Id === userId ? chat.user2 : chat.user1,
      lastMessage: chat.messages[0] || null,
      unreadCount: chat._count.messages
    }));

    res.json({
      success: true,
      data: {
        chats: formattedChats,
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

// Get single chat with messages
router.get('/:id', authenticateToken, async (req, res, next) => {
  try {
    const { id } = req.params;
    const { page = 1, limit = 50 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const userId = req.user.id;

    const chat = await prisma.chat.findUnique({
      where: { id },
      include: {
        user1: {
          select: {
            id: true,
            name: true,
            userType: true
          }
        },
        user2: {
          select: {
            id: true,
            name: true,
            userType: true
          }
        }
      }
    });

    if (!chat) {
      throw new AppError('Chat not found', 404);
    }

    // Check authorization
    if (chat.user1Id !== userId && chat.user2Id !== userId) {
      throw new AppError('Unauthorized access to chat', 403);
    }

    // Get messages with pagination
    const [messages, totalMessages] = await Promise.all([
      prisma.message.findMany({
        where: { chatId: id },
        include: {
          sender: {
            select: {
              id: true,
              name: true,
              userType: true
            }
          }
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: parseInt(limit)
      }),
      prisma.message.count({ where: { chatId: id } })
    ]);

    // Mark messages as read for current user
    await prisma.message.updateMany({
      where: {
        chatId: id,
        senderId: { not: userId },
        isRead: false
      },
      data: { isRead: true }
    });

    const otherParticipant = chat.user1Id === userId ? chat.user2 : chat.user1;

    res.json({
      success: true,
      data: {
        chat: {
          ...chat,
          otherParticipant
        },
        messages: messages.reverse(), // Show oldest first
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: totalMessages,
          pages: Math.ceil(totalMessages / parseInt(limit))
        }
      }
    });

  } catch (error) {
    next(error);
  }
});

// Send message - implements sendMessage() method from UML
router.post('/:id/messages', authenticateToken, async (req, res, next) => {
  try {
    const { id } = req.params;
    const { error, value } = sendMessageSchema.validate(req.body);
    
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        details: error.details
      });
    }

    const { content, messageType } = value;
    const userId = req.user.id;

    // Verify chat exists and user is participant
    const chat = await prisma.chat.findUnique({
      where: { id },
      include: {
        user1: true,
        user2: true
      }
    });

    if (!chat) {
      throw new AppError('Chat not found', 404);
    }

    if (chat.user1Id !== userId && chat.user2Id !== userId) {
      throw new AppError('Unauthorized to send message in this chat', 403);
    }

    if (!chat.isActive) {
      throw new AppError('Cannot send message to inactive chat', 400);
    }

    // Create message and update chat timestamp
    const message = await prisma.$transaction(async (tx) => {
      const newMessage = await tx.message.create({
        data: {
          chatId: id,
          senderId: userId,
          content,
          messageType,
          isRead: false
        },
        include: {
          sender: {
            select: {
              id: true,
              name: true,
              userType: true
            }
          }
        }
      });

      // Update chat timestamp
      await tx.chat.update({
        where: { id },
        data: { updatedAt: new Date() }
      });

      return newMessage;
    });

    // Create notification for the other participant
    const recipientId = chat.user1Id === userId ? chat.user2Id : chat.user1Id;
    await prisma.notification.create({
      data: {
        userId: recipientId,
        message: `New message from ${req.user.name}`,
        type: 'INFO',
        isRead: false
      }
    });

    res.status(201).json({
      success: true,
      message: 'Message sent successfully',
      data: { message }
    });

  } catch (error) {
    next(error);
  }
});

// Mark messages as read
router.patch('/:id/messages/read', authenticateToken, async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    // Verify chat exists and user is participant
    const chat = await prisma.chat.findUnique({
      where: { id }
    });

    if (!chat) {
      throw new AppError('Chat not found', 404);
    }

    if (chat.user1Id !== userId && chat.user2Id !== userId) {
      throw new AppError('Unauthorized access to chat', 403);
    }

    // Mark all unread messages from other user as read
    const result = await prisma.message.updateMany({
      where: {
        chatId: id,
        senderId: { not: userId },
        isRead: false
      },
      data: { isRead: true }
    });

    res.json({
      success: true,
      message: `${result.count} messages marked as read`
    });

  } catch (error) {
    next(error);
  }
});

// Archive/Unarchive chat
router.patch('/:id/archive', authenticateToken, async (req, res, next) => {
  try {
    const { id } = req.params;
    const archiveSchema = Joi.object({
      isActive: Joi.boolean().required()
    });

    const { error, value } = archiveSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        details: error.details
      });
    }

    const { isActive } = value;
    const userId = req.user.id;

    // Verify chat exists and user is participant
    const chat = await prisma.chat.findUnique({
      where: { id }
    });

    if (!chat) {
      throw new AppError('Chat not found', 404);
    }

    if (chat.user1Id !== userId && chat.user2Id !== userId) {
      throw new AppError('Unauthorized to modify this chat', 403);
    }

    const updatedChat = await prisma.chat.update({
      where: { id },
      data: { isActive }
    });

    res.json({
      success: true,
      message: `Chat ${isActive ? 'activated' : 'archived'} successfully`,
      data: { chat: updatedChat }
    });

  } catch (error) {
    next(error);
  }
});

// Delete chat (Admin only)
router.delete('/:id', authenticateToken, authorizeRoles('ADMIN'), async (req, res, next) => {
  try {
    const { id } = req.params;

    const chat = await prisma.chat.findUnique({
      where: { id },
      include: {
        _count: {
          select: { messages: true }
        }
      }
    });

    if (!chat) {
      throw new AppError('Chat not found', 404);
    }

    // Delete chat and all messages (cascade delete)
    await prisma.chat.delete({
      where: { id }
    });

    res.json({
      success: true,
      message: 'Chat deleted successfully'
    });

  } catch (error) {
    next(error);
  }
});

// Get chat statistics (Admin only)
router.get('/stats/overview', authenticateToken, authorizeRoles('ADMIN'), async (req, res, next) => {
  try {
    const [
      totalChats,
      activeChats,
      totalMessages,
      chatsByType,
      recentChats
    ] = await Promise.all([
      prisma.chat.count(),
      prisma.chat.count({ where: { isActive: true } }),
      prisma.message.count(),
      prisma.chat.groupBy({
        by: ['chatType'],
        _count: { chatType: true }
      }),
      prisma.chat.findMany({
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: {
          user1: {
            select: {
              name: true,
              userType: true
            }
          },
          user2: {
            select: {
              name: true,
              userType: true
            }
          },
          _count: {
            select: { messages: true }
          }
        }
      })
    ]);

    const typeStats = chatsByType.reduce((acc, item) => {
      acc[item.chatType] = item._count.chatType;
      return acc;
    }, {});

    res.json({
      success: true,
      data: {
        totalChats,
        activeChats,
        totalMessages,
        chatsByType: typeStats,
        recentChats
      }
    });

  } catch (error) {
    next(error);
  }
});

// Search chats and messages
router.get('/search/:query', authenticateToken, async (req, res, next) => {
  try {
    const { query } = req.params;
    const { page = 1, limit = 10 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const userId = req.user.id;

    // Search in messages where user is participant
    const messages = await prisma.message.findMany({
      where: {
        content: {
          contains: query,
          mode: 'insensitive'
        },
        chat: {
          OR: [
            { user1Id: userId },
            { user2Id: userId }
          ]
        }
      },
      include: {
        chat: {
          include: {
            user1: {
              select: {
                id: true,
                name: true,
                userType: true
              }
            },
            user2: {
              select: {
                id: true,
                name: true,
                userType: true
              }
            }
          }
        },
        sender: {
          select: {
            id: true,
            name: true,
            userType: true
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: parseInt(limit)
    });

    const total = await prisma.message.count({
      where: {
        content: {
          contains: query,
          mode: 'insensitive'
        },
        chat: {
          OR: [
            { user1Id: userId },
            { user2Id: userId }
          ]
        }
      }
    });

    res.json({
      success: true,
      data: {
        messages,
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

module.exports = router;
