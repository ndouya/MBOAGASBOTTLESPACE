const prisma = require('../config/database');

// Get inventory
const getInventory = async (req, res) => {
  try {
    const supplierId = req.user.id;

    const inventory = await prisma.inventory.findMany({
      where: { supplierId },
      include: {
        product: true,
      },
      orderBy: {
        product: {
          size: 'asc',
        },
      },
    });

    res.json({ inventory });
  } catch (error) {
    console.error('Get inventory error:', error);
    res.status(500).json({ error: 'Failed to fetch inventory' });
  }
};

// Update inventory
const updateInventory = async (req, res) => {
  try {
    const supplierId = req.user.id;
    const { productId, quantity } = req.body;

    if (quantity < 0) {
      return res.status(400).json({ error: 'Quantity cannot be negative' });
    }

    const inventory = await prisma.inventory.upsert({
      where: {
        supplierId_productId: {
          supplierId,
          productId,
        },
      },
      update: { quantity },
      create: {
        supplierId,
        productId,
        quantity,
      },
      include: {
        product: true,
      },
    });

    res.json({
      message: 'Inventory updated successfully',
      inventory,
    });
  } catch (error) {
    console.error('Update inventory error:', error);
    res.status(500).json({ error: 'Failed to update inventory' });
  }
};

// Get orders (for supplier)
const getOrders = async (req, res) => {
  try {
    const supplierId = req.user.id;
    const { status } = req.query;

    const orders = await prisma.order.findMany({
      where: {
        OR: [
          { supplierId },
          { status: 'PENDING', supplierId: null },
        ],
        ...(status && { status }),
      },
      include: {
        customer: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            phone: true,
            email: true,
          },
        },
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
    const supplierId = req.user.id;

    const order = await prisma.order.findFirst({
      where: {
        id,
        OR: [
          { supplierId },
          { status: 'PENDING', supplierId: null },
        ],
      },
      include: {
        customer: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            phone: true,
            email: true,
          },
        },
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

// Accept order
const acceptOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const supplierId = req.user.id;

    const order = await prisma.order.findFirst({
      where: {
        id,
        status: 'PENDING',
        supplierId: null,
      },
      include: {
        orderItems: {
          include: {
            product: true,
          },
        },
      },
    });

    if (!order) {
      return res.status(404).json({ error: 'Order not found or already accepted' });
    }

    // Check inventory availability
    for (const item of order.orderItems) {
      const inventory = await prisma.inventory.findUnique({
        where: {
          supplierId_productId: {
            supplierId,
            productId: item.productId,
          },
        },
      });

      if (!inventory || inventory.quantity < item.quantity) {
        return res.status(400).json({
          error: `Insufficient inventory for ${item.product.name}`,
        });
      }
    }

    // Update order and reduce inventory
    const updatedOrder = await prisma.$transaction(async (tx) => {
      // Update order
      const updated = await tx.order.update({
        where: { id },
        data: {
          supplierId,
          status: 'CONFIRMED',
        },
        include: {
          orderItems: {
            include: {
              product: true,
            },
          },
          customer: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              phone: true,
            },
          },
        },
      });

      // Reduce inventory
      for (const item of order.orderItems) {
        await tx.inventory.update({
          where: {
            supplierId_productId: {
              supplierId,
              productId: item.productId,
            },
          },
          data: {
            quantity: {
              decrement: item.quantity,
            },
          },
        });
      }

      return updated;
    });

    // Create notification for customer
    await prisma.notification.create({
      data: {
        userId: order.customerId,
        title: 'Order Confirmed',
        message: `Your order ${order.orderNumber} has been confirmed by the supplier.`,
      },
    });

    res.json({
      message: 'Order accepted successfully',
      order: updatedOrder,
    });
  } catch (error) {
    console.error('Accept order error:', error);
    res.status(500).json({ error: 'Failed to accept order' });
  }
};

// Assign delivery agent
const assignDeliveryAgent = async (req, res) => {
  try {
    const { id } = req.params;
    const { agentId } = req.body;
    const supplierId = req.user.id;

    // Verify order belongs to supplier
    const order = await prisma.order.findFirst({
      where: {
        id,
        supplierId,
        status: 'CONFIRMED',
      },
    });

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    // Verify agent exists and is active
    const agent = await prisma.user.findFirst({
      where: {
        id: agentId,
        role: 'DELIVERY_AGENT',
        isActive: true,
      },
    });

    if (!agent) {
      return res.status(404).json({ error: 'Delivery agent not found' });
    }

    // Update delivery and order
    const updatedOrder = await prisma.$transaction(async (tx) => {
      await tx.delivery.update({
        where: { orderId: id },
        data: {
          agentId,
          assignedAt: new Date(),
        },
      });

      return await tx.order.update({
        where: { id },
        data: { status: 'ASSIGNED' },
        include: {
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
        },
      });
    });

    // Create notifications
    await prisma.notification.createMany({
      data: [
        {
          userId: order.customerId,
          title: 'Delivery Assigned',
          message: `A delivery agent has been assigned to your order ${order.orderNumber}.`,
        },
        {
          userId: agentId,
          title: 'New Delivery Assignment',
          message: `You have been assigned to deliver order ${order.orderNumber}.`,
        },
      ],
    });

    res.json({
      message: 'Delivery agent assigned successfully',
      order: updatedOrder,
    });
  } catch (error) {
    console.error('Assign agent error:', error);
    res.status(500).json({ error: 'Failed to assign delivery agent' });
  }
};

// Get available delivery agents
const getDeliveryAgents = async (req, res) => {
  try {
    const agents = await prisma.user.findMany({
      where: {
        role: 'DELIVERY_AGENT',
        isActive: true,
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        phone: true,
        email: true,
      },
    });

    res.json({ agents });
  } catch (error) {
    console.error('Get agents error:', error);
    res.status(500).json({ error: 'Failed to fetch delivery agents' });
  }
};

// Get dashboard statistics
const getDashboard = async (req, res) => {
  try {
    const supplierId = req.user.id;

    const [
      totalOrders,
      pendingOrders,
      completedOrders,
      totalRevenue,
      lowStockItems,
    ] = await Promise.all([
      prisma.order.count({
        where: { supplierId },
      }),
      prisma.order.count({
        where: {
          OR: [
            { supplierId, status: { in: ['CONFIRMED', 'ASSIGNED', 'IN_TRANSIT'] } },
            { status: 'PENDING', supplierId: null },
          ],
        },
      }),
      prisma.order.count({
        where: { supplierId, status: 'DELIVERED' },
      }),
      prisma.order.aggregate({
        where: {
          supplierId,
          status: 'DELIVERED',
          paymentStatus: 'COMPLETED',
        },
        _sum: {
          totalAmount: true,
        },
      }),
      prisma.inventory.findMany({
        where: {
          supplierId,
          quantity: { lte: 10 },
        },
        include: {
          product: true,
        },
      }),
    ]);

    res.json({
      statistics: {
        totalOrders,
        pendingOrders,
        completedOrders,
        totalRevenue: totalRevenue._sum.totalAmount || 0,
        lowStockItems: lowStockItems.length,
      },
      lowStockItems,
    });
  } catch (error) {
    console.error('Get dashboard error:', error);
    res.status(500).json({ error: 'Failed to fetch dashboard data' });
  }
};

module.exports = {
  getInventory,
  updateInventory,
  getOrders,
  getOrderById,
  acceptOrder,
  assignDeliveryAgent,
  getDeliveryAgents,
  getDashboard,
};
