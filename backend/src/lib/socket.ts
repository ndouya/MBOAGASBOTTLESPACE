import { Server } from 'socket.io';

interface OrderUpdate {
  orderId: string;
  status: string;
  message?: string;
  timestamp: string;
}

interface DeliveryUpdate {
  orderId: string;
  deliveryStatus: string;
  location?: {
    latitude: number;
    longitude: number;
  };
  estimatedArrival?: string;
  timestamp: string;
}

export const setupSocket = (io: Server) => {
  io.on('connection', (socket) => {
    console.log('Client connected:', socket.id);
    
    // Join user-specific room for personalized updates
    socket.on('join-user-room', (userId: string) => {
      socket.join(`user-${userId}`);
      console.log(`User ${userId} joined their room`);
    });

    // Join order-specific room for order tracking
    socket.on('join-order-room', (orderId: string) => {
      socket.join(`order-${orderId}`);
      console.log(`Client joined order room: ${orderId}`);
    });

    // Handle order status updates (from suppliers/admins)
    socket.on('order-status-update', (data: OrderUpdate) => {
      // Broadcast to all clients tracking this order
      io.to(`order-${data.orderId}`).emit('order-status-changed', {
        orderId: data.orderId,
        status: data.status,
        message: data.message || `Order status updated to ${data.status}`,
        timestamp: data.timestamp
      });
      
      console.log(`Order ${data.orderId} status updated to ${data.status}`);
    });

    // Handle delivery tracking updates
    socket.on('delivery-update', (data: DeliveryUpdate) => {
      // Broadcast to all clients tracking this order
      io.to(`order-${data.orderId}`).emit('delivery-status-changed', {
        orderId: data.orderId,
        deliveryStatus: data.deliveryStatus,
        location: data.location,
        estimatedArrival: data.estimatedArrival,
        timestamp: data.timestamp
      });
      
      console.log(`Delivery for order ${data.orderId} updated: ${data.deliveryStatus}`);
    });

    // Handle supplier inventory updates
    socket.on('inventory-update', (data: { supplierId: string; productId: string; stock: number }) => {
      // Broadcast to all clients (for real-time stock updates)
      io.emit('inventory-changed', {
        supplierId: data.supplierId,
        productId: data.productId,
        stock: data.stock,
        timestamp: new Date().toISOString()
      });
    });

    // Handle new order notifications (for suppliers)
    socket.on('new-order-notification', (data: { supplierId: string; orderId: string; orderNumber: string }) => {
      // Send notification to supplier
      io.to(`user-${data.supplierId}`).emit('new-order', {
        orderId: data.orderId,
        orderNumber: data.orderNumber,
        message: `New order received: ${data.orderNumber}`,
        timestamp: new Date().toISOString()
      });
    });

    // Handle chat messages for order communication
    socket.on('order-message', (data: { orderId: string; senderId: string; senderName: string; message: string }) => {
      io.to(`order-${data.orderId}`).emit('order-message-received', {
        orderId: data.orderId,
        senderId: data.senderId,
        senderName: data.senderName,
        message: data.message,
        timestamp: new Date().toISOString()
      });
    });

    // Handle disconnect
    socket.on('disconnect', () => {
      console.log('Client disconnected:', socket.id);
    });

    // Send welcome message
    socket.emit('connected', {
      message: 'Connected to MBao Gas Bot real-time service',
      timestamp: new Date().toISOString(),
    });
  });

  // Helper function to emit order updates from API routes
  return {
    emitOrderUpdate: (orderId: string, status: string, message?: string) => {
      io.to(`order-${orderId}`).emit('order-status-changed', {
        orderId,
        status,
        message: message || `Order status updated to ${status}`,
        timestamp: new Date().toISOString()
      });
    },
    
    emitDeliveryUpdate: (orderId: string, deliveryStatus: string, location?: { latitude: number; longitude: number }) => {
      io.to(`order-${orderId}`).emit('delivery-status-changed', {
        orderId,
        deliveryStatus,
        location,
        timestamp: new Date().toISOString()
      });
    },
    
    emitNewOrderNotification: (supplierId: string, orderId: string, orderNumber: string) => {
      io.to(`user-${supplierId}`).emit('new-order', {
        orderId,
        orderNumber,
        message: `New order received: ${orderNumber}`,
        timestamp: new Date().toISOString()
      });
    }
  };
};
