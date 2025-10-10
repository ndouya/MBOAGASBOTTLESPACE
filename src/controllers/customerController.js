const prisma = require('../config/database');
const { generateOrderNumber } = require('../utils/helpers');

// Get all products
const getProducts = async (req, res) => {
  try {
    const { type, size, brand } = req.query;

    const products = await prisma.product.findMany({
      where: {
        isActive: true,
        ...(type && { type }),
        ...(size && { size }),
        ...(brand && { brand }),
      },
      orderBy: [{ brand: 'asc' }, { size: 'asc' }, { price: 'asc' }],
    });

    // Group products by brand for better UI display
    const groupedByBrand = products.reduce((acc, product) => {
      if (!acc[product.brand]) {
        acc[product.brand] = [];
      }
      acc[product.brand].push(product);
      return acc;
    }, {});

    res.json({ 
      products,
      groupedByBrand,
      brands: [...new Set(products.map(p => p.brand))],
    });
  } catch (error) {
    console.error('Get products error:', error);
    res.status(500).json({ error: 'Failed to fetch products' });
  }
};

// Get product by ID
const getProductById = async (req, res) => {
  try {
    const { id } = req.params;

    const product = await prisma.product.findUnique({
      where: { id },
    });

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    res.json({ product });
  } catch (error) {
    console.error('Get product error:', error);
    res.status(500).json({ error: 'Failed to fetch product' });
  }
};

// Create order
const createOrder = async (req, res) => {
  try {
    const { items, deliveryAddressId, paymentMethod, notes } = req.body;
    const customerId = req.user.id;

    // Validate address belongs to customer
    const address = await prisma.address.findFirst({
      where: {
        id: deliveryAddressId,
        userId: customerId,
      },
    });

    if (!address) {
      return res.status(404).json({ error: 'Delivery address not found' });
    }

    // Validate products and calculate total
    let totalAmount = 0;
    const orderItems = [];

    for (const item of items) {
      const product = await prisma.product.findUnique({
        where: { id: item.productId },
      });

      if (!product || !product.isActive) {
        return res.status(400).json({ error: `Product ${item.productId} not available` });
      }

      if (item.quantity <= 0) {
        return res.status(400).json({ error: 'Invalid quantity' });
      }

      totalAmount += product.price * item.quantity;
      orderItems.push({
        productId: product.id,
        quantity: item.quantity,
        price: product.price,
      });
    }

    // Create order with items
    const order = await prisma.order.create({
      data: {
        orderNumber: generateOrderNumber(),
        customerId,
        deliveryAddressId,
        totalAmount,
        paymentMethod: paymentMethod || 'CASH',
        notes,
        orderItems: {
          create: orderItems,
        },
        delivery: {
          create: {},
        },
      },
      include: {
        orderItems: {
          include: {
            product: true,
          },
        },
        deliveryAddress: true,
        delivery: true,
      },
    });

    // Create notification for customer
    await prisma.notification.create({
      data: {
        userId: customerId,
        title: 'Order Created',
        message: `Your order ${order.orderNumber} has been created successfully. Total: ${totalAmount} FCFA`,
      },
    });

    res.status(201).json({
      message: 'Order created successfully',
      order,
    });
  } catch (error) {
    console.error('Create order error:', error);
    res.status(500).json({ error: 'Failed to create order' });
  }
};

// Get customer orders
const getOrders = async (req, res) => {
  try {
    const customerId = req.user.id;
    const { status } = req.query;

    const orders = await prisma.order.findMany({
      where: {
        customerId,
        ...(status && { status }),
      },
      include: {
        orderItems: {
          include: {
            product: true,
          },
        },
        deliveryAddress: true,
        delivery: {
          include: {
            agent: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                phone: true,
              },
            },
          },
        },
        supplier: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            phone: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ orders });
  } catch (error) {
    console.error('Get orders error:', error);
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
};

// Get order by ID
const getOrderById = async (req, res) => {
  try {
    const { id } = req.params;
    const customerId = req.user.id;

    const order = await prisma.order.findFirst({
      where: {
        id,
        customerId,
      },
      include: {
        orderItems: {
          include: {
            product: true,
          },
        },
        deliveryAddress: true,
        delivery: {
          include: {
            agent: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                phone: true,
              },
            },
          },
        },
        supplier: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            phone: true,
          },
        },
        payments: true,
      },
    });

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    res.json({ order });
  } catch (error) {
    console.error('Get order error:', error);
    res.status(500).json({ error: 'Failed to fetch order' });
  }
};

// Cancel order
const cancelOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const customerId = req.user.id;

    const order = await prisma.order.findFirst({
      where: {
        id,
        customerId,
      },
    });

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    if (!['PENDING', 'CONFIRMED'].includes(order.status)) {
      return res.status(400).json({ error: 'Order cannot be cancelled at this stage' });
    }

    const updatedOrder = await prisma.order.update({
      where: { id },
      data: { status: 'CANCELLED' },
      include: {
        orderItems: {
          include: {
            product: true,
          },
        },
      },
    });

    // Create notification
    await prisma.notification.create({
      data: {
        userId: customerId,
        title: 'Order Cancelled',
        message: `Your order ${order.orderNumber} has been cancelled.`,
      },
    });

    res.json({
      message: 'Order cancelled successfully',
      order: updatedOrder,
    });
  } catch (error) {
    console.error('Cancel order error:', error);
    res.status(500).json({ error: 'Failed to cancel order' });
  }
};

// Address Management
const getAddresses = async (req, res) => {
  try {
    const userId = req.user.id;

    const addresses = await prisma.address.findMany({
      where: { userId },
      orderBy: { isDefault: 'desc' },
    });

    res.json({ addresses });
  } catch (error) {
    console.error('Get addresses error:', error);
    res.status(500).json({ error: 'Failed to fetch addresses' });
  }
};

const createAddress = async (req, res) => {
  try {
    const userId = req.user.id;
    const { label, street, city, region, postalCode, landmark, phone, isDefault } = req.body;

    // If this is set as default, unset other defaults
    if (isDefault) {
      await prisma.address.updateMany({
        where: { userId },
        data: { isDefault: false },
      });
    }

    const address = await prisma.address.create({
      data: {
        userId,
        label,
        street,
        city,
        region,
        postalCode,
        landmark,
        phone,
        isDefault: isDefault || false,
      },
    });

    res.status(201).json({
      message: 'Address created successfully',
      address,
    });
  } catch (error) {
    console.error('Create address error:', error);
    res.status(500).json({ error: 'Failed to create address' });
  }
};

const updateAddress = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const { label, street, city, region, postalCode, landmark, phone, isDefault } = req.body;

    // Check if address belongs to user
    const existingAddress = await prisma.address.findFirst({
      where: { id, userId },
    });

    if (!existingAddress) {
      return res.status(404).json({ error: 'Address not found' });
    }

    // If this is set as default, unset other defaults
    if (isDefault) {
      await prisma.address.updateMany({
        where: { userId, id: { not: id } },
        data: { isDefault: false },
      });
    }

    const address = await prisma.address.update({
      where: { id },
      data: {
        ...(label && { label }),
        ...(street && { street }),
        ...(city && { city }),
        ...(region && { region }),
        ...(postalCode !== undefined && { postalCode }),
        ...(landmark !== undefined && { landmark }),
        ...(phone && { phone }),
        ...(isDefault !== undefined && { isDefault }),
      },
    });

    res.json({
      message: 'Address updated successfully',
      address,
    });
  } catch (error) {
    console.error('Update address error:', error);
    res.status(500).json({ error: 'Failed to update address' });
  }
};

const deleteAddress = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const address = await prisma.address.findFirst({
      where: { id, userId },
    });

    if (!address) {
      return res.status(404).json({ error: 'Address not found' });
    }

    await prisma.address.delete({
      where: { id },
    });

    res.json({ message: 'Address deleted successfully' });
  } catch (error) {
    console.error('Delete address error:', error);
    res.status(500).json({ error: 'Failed to delete address' });
  }
};

// Get notifications
const getNotifications = async (req, res) => {
  try {
    const userId = req.user.id;

    const notifications = await prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    res.json({ notifications });
  } catch (error) {
    console.error('Get notifications error:', error);
    res.status(500).json({ error: 'Failed to fetch notifications' });
  }
};

// Mark notification as read
const markNotificationRead = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const notification = await prisma.notification.findFirst({
      where: { id, userId },
    });

    if (!notification) {
      return res.status(404).json({ error: 'Notification not found' });
    }

    await prisma.notification.update({
      where: { id },
      data: { isRead: true },
    });

    res.json({ message: 'Notification marked as read' });
  } catch (error) {
    console.error('Mark notification error:', error);
    res.status(500).json({ error: 'Failed to update notification' });
  }
};

module.exports = {
  getProducts,
  getProductById,
  createOrder,
  getOrders,
  getOrderById,
  cancelOrder,
  getAddresses,
  createAddress,
  updateAddress,
  deleteAddress,
  getNotifications,
  markNotificationRead,
};
