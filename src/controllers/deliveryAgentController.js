const prisma = require('../config/database');

// Get assigned deliveries
const getDeliveries = async (req, res) => {
  try {
    const agentId = req.user.id;
    const { status } = req.query;

    const deliveries = await prisma.delivery.findMany({
      where: {
        agentId,
        ...(status && {
          order: {
            status,
          },
        }),
      },
      include: {
        order: {
          include: {
            customer: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                phone: true,
              },
            },
            orderItems: {
              include: {
                product: true,
              },
            },
            deliveryAddress: true,
            supplier: {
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
      orderBy: {
        assignedAt: 'desc',
      },
    });

    res.json({ deliveries });
  } catch (error) {
    console.error('Get deliveries error:', error);
    res.status(500).json({ error: 'Failed to fetch deliveries' });
  }
};

// Get delivery by ID
const getDeliveryById = async (req, res) => {
  try {
    const { id } = req.params;
    const agentId = req.user.id;

    const delivery = await prisma.delivery.findFirst({
      where: {
        id,
        agentId,
      },
      include: {
        order: {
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
        },
      },
    });

    if (!delivery) {
      return res.status(404).json({ error: 'Delivery not found' });
    }

    res.json({ delivery });
  } catch (error) {
    console.error('Get delivery error:', error);
    res.status(500).json({ error: 'Failed to fetch delivery' });
  }
};

// Start delivery (pickup)
const startDelivery = async (req, res) => {
  try {
    const { id } = req.params;
    const agentId = req.user.id;

    const delivery = await prisma.delivery.findFirst({
      where: {
        id,
        agentId,
      },
      include: {
        order: true,
      },
    });

    if (!delivery) {
      return res.status(404).json({ error: 'Delivery not found' });
    }

    if (delivery.order.status !== 'ASSIGNED') {
      return res.status(400).json({ error: 'Delivery cannot be started at this stage' });
    }

    const updatedDelivery = await prisma.$transaction(async (tx) => {
      await tx.delivery.update({
        where: { id },
        data: {
          pickedUpAt: new Date(),
        },
      });

      await tx.order.update({
        where: { id: delivery.orderId },
        data: { status: 'IN_TRANSIT' },
      });

      return await tx.delivery.findUnique({
        where: { id },
        include: {
          order: {
            include: {
              customer: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  phone: true,
                },
              },
              orderItems: {
                include: {
                  product: true,
                },
              },
              deliveryAddress: true,
            },
          },
        },
      });
    });

    // Create notification for customer
    await prisma.notification.create({
      data: {
        userId: delivery.order.customerId,
        title: 'Delivery In Transit',
        message: `Your order ${delivery.order.orderNumber} is now on its way!`,
      },
    });

    res.json({
      message: 'Delivery started successfully',
      delivery: updatedDelivery,
    });
  } catch (error) {
    console.error('Start delivery error:', error);
    res.status(500).json({ error: 'Failed to start delivery' });
  }
};

// Update location
const updateLocation = async (req, res) => {
  try {
    const { id } = req.params;
    const { location } = req.body;
    const agentId = req.user.id;

    const delivery = await prisma.delivery.findFirst({
      where: {
        id,
        agentId,
      },
    });

    if (!delivery) {
      return res.status(404).json({ error: 'Delivery not found' });
    }

    const updatedDelivery = await prisma.delivery.update({
      where: { id },
      data: { actualLocation: location },
    });

    res.json({
      message: 'Location updated successfully',
      delivery: updatedDelivery,
    });
  } catch (error) {
    console.error('Update location error:', error);
    res.status(500).json({ error: 'Failed to update location' });
  }
};

// Complete delivery
const completeDelivery = async (req, res) => {
  try {
    const { id } = req.params;
    const { notes, paymentReceived } = req.body;
    const agentId = req.user.id;

    const delivery = await prisma.delivery.findFirst({
      where: {
        id,
        agentId,
      },
      include: {
        order: true,
      },
    });

    if (!delivery) {
      return res.status(404).json({ error: 'Delivery not found' });
    }

    if (delivery.order.status !== 'IN_TRANSIT') {
      return res.status(400).json({ error: 'Delivery cannot be completed at this stage' });
    }

    const updatedDelivery = await prisma.$transaction(async (tx) => {
      await tx.delivery.update({
        where: { id },
        data: {
          deliveredAt: new Date(),
          notes,
        },
      });

      await tx.order.update({
        where: { id: delivery.orderId },
        data: {
          status: 'DELIVERED',
          ...(paymentReceived && delivery.order.paymentMethod === 'CASH' && {
            paymentStatus: 'COMPLETED',
          }),
        },
      });

      // Create payment record if cash payment received
      if (paymentReceived && delivery.order.paymentMethod === 'CASH') {
        await tx.payment.create({
          data: {
            orderId: delivery.orderId,
            amount: delivery.order.totalAmount,
            method: 'CASH',
            status: 'COMPLETED',
            reference: `CASH-${delivery.order.orderNumber}`,
            notes: 'Cash payment received on delivery',
          },
        });
      }

      return await tx.delivery.findUnique({
        where: { id },
        include: {
          order: {
            include: {
              customer: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  phone: true,
                },
              },
              orderItems: {
                include: {
                  product: true,
                },
              },
            },
          },
        },
      });
    });

    // Create notification for customer
    await prisma.notification.create({
      data: {
        userId: delivery.order.customerId,
        title: 'Delivery Completed',
        message: `Your order ${delivery.order.orderNumber} has been delivered successfully!`,
      },
    });

    res.json({
      message: 'Delivery completed successfully',
      delivery: updatedDelivery,
    });
  } catch (error) {
    console.error('Complete delivery error:', error);
    res.status(500).json({ error: 'Failed to complete delivery' });
  }
};

// Get dashboard statistics
const getDashboard = async (req, res) => {
  try {
    const agentId = req.user.id;

    const [
      totalDeliveries,
      pendingDeliveries,
      inTransitDeliveries,
      completedDeliveries,
      todayDeliveries,
    ] = await Promise.all([
      prisma.delivery.count({
        where: { agentId },
      }),
      prisma.delivery.count({
        where: {
          agentId,
          order: {
            status: 'ASSIGNED',
          },
        },
      }),
      prisma.delivery.count({
        where: {
          agentId,
          order: {
            status: 'IN_TRANSIT',
          },
        },
      }),
      prisma.delivery.count({
        where: {
          agentId,
          order: {
            status: 'DELIVERED',
          },
        },
      }),
      prisma.delivery.count({
        where: {
          agentId,
          deliveredAt: {
            gte: new Date(new Date().setHours(0, 0, 0, 0)),
          },
        },
      }),
    ]);

    res.json({
      statistics: {
        totalDeliveries,
        pendingDeliveries,
        inTransitDeliveries,
        completedDeliveries,
        todayDeliveries,
      },
    });
  } catch (error) {
    console.error('Get dashboard error:', error);
    res.status(500).json({ error: 'Failed to fetch dashboard data' });
  }
};

module.exports = {
  getDeliveries,
  getDeliveryById,
  startDelivery,
  updateLocation,
  completeDelivery,
  getDashboard,
};
