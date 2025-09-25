const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// Socket authentication middleware
const authenticateSocket = async (socket, next) => {
  try {
    const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.replace('Bearer ', '');
    
    if (!token) {
      return next(new Error('Authentication token required'));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      include: {
        customer: true,
        supplier: true,
        deliveryAgent: true,
        admin: true
      }
    });

    if (!user || !user.isActive) {
      return next(new Error('User not found or inactive'));
    }

    socket.user = user;
    next();
  } catch (error) {
    next(new Error('Invalid authentication token'));
  }
};

// Setup Socket.IO
const setupSocketIO = (io) => {
  // Authentication middleware
  io.use(authenticateSocket);

  io.on('connection', (socket) => {
    console.log(`User ${socket.user.name} connected with socket ID: ${socket.id}`);

    // Join user to their personal room
    socket.join(`user_${socket.user.id}`);

    // Join user to their role-specific room
    socket.join(`${socket.user.userType.toLowerCase()}_${socket.user.id}`);

    // Handle joining chat rooms
    socket.on('join_chat', async (chatId) => {
      try {
        // Verify user is participant in this chat
        const chat = await prisma.chat.findFirst({
          where: {
            id: chatId,
            OR: [
              { user1Id: socket.user.id },
              { user2Id: socket.user.id }
            ]
          }
        });

        if (chat) {
          socket.join(`chat_${chatId}`);
          socket.emit('joined_chat', { chatId });
          console.log(`User ${socket.user.name} joined chat ${chatId}`);
        } else {
          socket.emit('error', { message: 'Unauthorized to join this chat' });
        }
      } catch (error) {
        socket.emit('error', { message: 'Failed to join chat' });
      }
    });

    // Handle leaving chat rooms
    socket.on('leave_chat', (chatId) => {
      socket.leave(`chat_${chatId}`);
      socket.emit('left_chat', { chatId });
      console.log(`User ${socket.user.name} left chat ${chatId}`);
    });

    // Handle sending messages
    socket.on('send_message', async (data) => {
      try {
        const { chatId, content, messageType = 'TEXT' } = data;

        // Verify user is participant in this chat
        const chat = await prisma.chat.findFirst({
          where: {
            id: chatId,
            OR: [
              { user1Id: socket.user.id },
              { user2Id: socket.user.id }
            ]
          },
          include: {
            user1: { select: { id: true, name: true } },
            user2: { select: { id: true, name: true } }
          }
        });

        if (!chat) {
          socket.emit('error', { message: 'Unauthorized to send message in this chat' });
          return;
        }

        // Create message in database
        const message = await prisma.message.create({
          data: {
            chatId,
            senderId: socket.user.id,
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
        await prisma.chat.update({
          where: { id: chatId },
          data: { updatedAt: new Date() }
        });

        // Emit message to all participants in the chat
        io.to(`chat_${chatId}`).emit('new_message', {
          id: message.id,
          chatId: message.chatId,
          content: message.content,
          messageType: message.messageType,
          sender: message.sender,
          createdAt: message.createdAt,
          isRead: message.isRead
        });

        // Send notification to the other participant if they're not in the chat room
        const otherUserId = chat.user1Id === socket.user.id ? chat.user2Id : chat.user1Id;
        const otherUserSockets = await io.in(`user_${otherUserId}`).fetchSockets();
        const isOtherUserInChat = otherUserSockets.some(s => s.rooms.has(`chat_${chatId}`));

        if (!isOtherUserInChat) {
          // Create notification in database
          await prisma.notification.create({
            data: {
              userId: otherUserId,
              message: `New message from ${socket.user.name}`,
              type: 'INFO',
              isRead: false
            }
          });

          // Emit notification
          io.to(`user_${otherUserId}`).emit('new_notification', {
            message: `New message from ${socket.user.name}`,
            type: 'INFO',
            chatId: chatId
          });
        }

      } catch (error) {
        console.error('Error sending message:', error);
        socket.emit('error', { message: 'Failed to send message' });
      }
    });

    // Handle marking messages as read
    socket.on('mark_messages_read', async (data) => {
      try {
        const { chatId } = data;

        // Verify user is participant in this chat
        const chat = await prisma.chat.findFirst({
          where: {
            id: chatId,
            OR: [
              { user1Id: socket.user.id },
              { user2Id: socket.user.id }
            ]
          }
        });

        if (!chat) {
          socket.emit('error', { message: 'Unauthorized access to chat' });
          return;
        }

        // Mark messages as read
        await prisma.message.updateMany({
          where: {
            chatId: chatId,
            senderId: { not: socket.user.id },
            isRead: false
          },
          data: { isRead: true }
        });

        // Notify other participants that messages were read
        socket.to(`chat_${chatId}`).emit('messages_read', {
          chatId: chatId,
          readBy: socket.user.id
        });

      } catch (error) {
        console.error('Error marking messages as read:', error);
        socket.emit('error', { message: 'Failed to mark messages as read' });
      }
    });

    // Handle typing indicators
    socket.on('typing_start', (data) => {
      const { chatId } = data;
      socket.to(`chat_${chatId}`).emit('user_typing', {
        userId: socket.user.id,
        userName: socket.user.name,
        chatId: chatId
      });
    });

    socket.on('typing_stop', (data) => {
      const { chatId } = data;
      socket.to(`chat_${chatId}`).emit('user_stopped_typing', {
        userId: socket.user.id,
        chatId: chatId
      });
    });

    // Handle order status updates (for real-time notifications)
    socket.on('order_status_update', async (data) => {
      try {
        const { orderId, status } = data;

        // Verify user has permission to update this order
        const order = await prisma.order.findUnique({
          where: { id: orderId },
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
          socket.emit('error', { message: 'Order not found' });
          return;
        }

        // Check authorization
        let hasPermission = false;
        if (socket.user.userType === 'ADMIN') {
          hasPermission = true;
        } else if (socket.user.userType === 'SUPPLIER') {
          hasPermission = order.orderItems.some(item => 
            item.product.supplier.userId === socket.user.id
          );
        } else if (socket.user.userType === 'DELIVERY_AGENT') {
          hasPermission = order.deliveryAgentId === socket.user.deliveryAgent?.id;
        }

        if (!hasPermission) {
          socket.emit('error', { message: 'Unauthorized to update this order' });
          return;
        }

        // Emit real-time update to customer
        io.to(`user_${order.customer.userId}`).emit('order_status_updated', {
          orderId: orderId,
          status: status,
          updatedBy: socket.user.name,
          timestamp: new Date()
        });

        // Emit to suppliers if needed
        const supplierUserIds = [...new Set(order.orderItems.map(item => item.product.supplier.userId))];
        supplierUserIds.forEach(supplierId => {
          if (supplierId !== socket.user.id) {
            io.to(`user_${supplierId}`).emit('order_status_updated', {
              orderId: orderId,
              status: status,
              updatedBy: socket.user.name,
              timestamp: new Date()
            });
          }
        });

      } catch (error) {
        console.error('Error updating order status:', error);
        socket.emit('error', { message: 'Failed to update order status' });
      }
    });

    // Handle notifications
    socket.on('mark_notification_read', async (data) => {
      try {
        const { notificationId } = data;

        const notification = await prisma.notification.findUnique({
          where: { id: notificationId }
        });

        if (!notification || notification.userId !== socket.user.id) {
          socket.emit('error', { message: 'Notification not found or unauthorized' });
          return;
        }

        await prisma.notification.update({
          where: { id: notificationId },
          data: { isRead: true }
        });

        socket.emit('notification_marked_read', { notificationId });

      } catch (error) {
        console.error('Error marking notification as read:', error);
        socket.emit('error', { message: 'Failed to mark notification as read' });
      }
    });

    // Handle location updates from delivery agents
    socket.on('location_update', async (data) => {
      try {
        const { latitude, longitude } = data;

        // Only delivery agents can send location updates
        if (socket.user.userType !== 'DELIVERY_AGENT') {
          socket.emit('error', { message: 'Unauthorized to send location updates' });
          return;
        }

        if (!latitude || !longitude) {
          socket.emit('error', { message: 'Latitude and longitude are required' });
          return;
        }

        // Update delivery agent location in database
        await prisma.deliveryAgent.update({
          where: { id: socket.user.deliveryAgent.id },
          data: {
            currentLatitude: latitude,
            currentLongitude: longitude,
            lastLocationUpdate: new Date()
          }
        });

        // Find active orders for this delivery agent
        const activeOrders = await prisma.order.findMany({
          where: {
            deliveryAgentId: socket.user.deliveryAgent.id,
            orderStatus: {
              in: ['OUT_FOR_DELIVERY', 'PREPARING']
            }
          },
          include: {
            customer: { include: { user: true } }
          }
        });

        // Emit location update to customers with active orders
        activeOrders.forEach(order => {
          io.to(`user_${order.customer.userId}`).emit('delivery_location_update', {
            orderId: order.id,
            agentId: socket.user.deliveryAgent.id,
            agentName: socket.user.name,
            latitude: latitude,
            longitude: longitude,
            timestamp: new Date()
          });
        });

        // Emit to admin users for monitoring
        io.to('admin').emit('agent_location_update', {
          agentId: socket.user.deliveryAgent.id,
          agentName: socket.user.name,
          latitude: latitude,
          longitude: longitude,
          timestamp: new Date()
        });

        socket.emit('location_update_success', {
          message: 'Location updated successfully',
          timestamp: new Date()
        });

      } catch (error) {
        console.error('Error updating location:', error);
        socket.emit('error', { message: 'Failed to update location' });
      }
    });

    // Handle delivery agent availability updates
    socket.on('availability_update', async (data) => {
      try {
        const { isAvailable } = data;

        if (socket.user.userType !== 'DELIVERY_AGENT') {
          socket.emit('error', { message: 'Unauthorized to update availability' });
          return;
        }

        await prisma.deliveryAgent.update({
          where: { id: socket.user.deliveryAgent.id },
          data: { isAvailable: Boolean(isAvailable) }
        });

        // Notify admin users about availability change
        io.to('admin').emit('agent_availability_update', {
          agentId: socket.user.deliveryAgent.id,
          agentName: socket.user.name,
          isAvailable: Boolean(isAvailable),
          timestamp: new Date()
        });

        socket.emit('availability_update_success', {
          message: 'Availability updated successfully',
          isAvailable: Boolean(isAvailable)
        });

      } catch (error) {
        console.error('Error updating availability:', error);
        socket.emit('error', { message: 'Failed to update availability' });
      }
    });

    // Handle disconnection
    socket.on('disconnect', () => {
      console.log(`User ${socket.user.name} disconnected`);
    });

    // Handle errors
    socket.on('error', (error) => {
      console.error('Socket error:', error);
    });
  });

  return io;
};

// Utility function to emit location updates
const emitLocationUpdate = (io, agentId, locationData) => {
  try {
    // Emit to customers with active orders from this agent
    io.emit('delivery_location_update', {
      agentId: agentId,
      ...locationData
    });
  } catch (error) {
    console.error('Error emitting location update:', error);
  }
};

// Utility functions for sending notifications
const sendNotificationToUser = async (io, userId, notification) => {
  try {
    // Save notification to database
    const savedNotification = await prisma.notification.create({
      data: {
        userId: userId,
        message: notification.message,
        type: notification.type || 'INFO',
        isRead: false
      }
    });

    // Send real-time notification
    io.to(`user_${userId}`).emit('new_notification', {
      id: savedNotification.id,
      message: savedNotification.message,
      type: savedNotification.type,
      createdAt: savedNotification.createdAt
    });

    return savedNotification;
  } catch (error) {
    console.error('Error sending notification:', error);
    return null;
  }
};

const sendNotificationToRole = async (io, userType, notification) => {
  try {
    // Get all users of the specified type
    const users = await prisma.user.findMany({
      where: {
        userType: userType,
        isActive: true
      },
      select: { id: true }
    });

    // Create notifications for all users
    const notifications = await prisma.notification.createMany({
      data: users.map(user => ({
        userId: user.id,
        message: notification.message,
        type: notification.type || 'INFO',
        isRead: false
      }))
    });

    // Send real-time notifications
    users.forEach(user => {
      io.to(`user_${user.id}`).emit('new_notification', {
        message: notification.message,
        type: notification.type || 'INFO',
        createdAt: new Date()
      });
    });

    return notifications;
  } catch (error) {
    console.error('Error sending role notification:', error);
    return null;
  }
};

module.exports = {
  setupSocketIO,
  emitLocationUpdate,
  sendNotificationToUser,
  sendNotificationToRole
};
