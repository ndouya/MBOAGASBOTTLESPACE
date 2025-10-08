import { Router } from 'express'
import { db } from '../lib/db'
import { requireAuth } from '../lib/auth'
import { validateRequest, createOrderSchema, updateOrderStatusSchema } from '../lib/validation'

const router = Router()

// Get orders with filters
router.get('/', async (req, res) => {
  try {
    const { clientId, supplierId, status, limit = '50' } = req.query

    const where: any = {}
    if (clientId) where.clientId = clientId
    if (supplierId) where.supplierId = supplierId
    if (status) where.status = status

    const orders = await db.order.findMany({
      where,
      include: {
        client: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            city: true
          }
        },
        supplier: {
          include: {
            user: {
              select: {
                name: true,
                phone: true
              }
            },
            brand: true
          }
        },
        orderItems: {
          include: {
            product: {
              include: {
                brand: true
              }
            }
          }
        },
        delivery: {
          select: {
            id: true,
            status: true,
            deliveryAgentId: true,
            pickupTime: true,
            deliveryTime: true,
            notes: true
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: parseInt(limit as string)
    })

    res.json(orders)
  } catch (error) {
    console.error('Error fetching orders:', error)
    res.status(500).json({ error: 'Failed to fetch orders' })
  }
})

// Create new order
router.post('/', requireAuth(['CLIENT', 'ADMIN']), async (req, res) => {
  try {
    // Validate request body
    const validation = validateRequest(createOrderSchema, req.body)
    if (!validation.success) {
      return res.status(400).json({ error: validation.error })
    }

    const { 
      clientId, 
      items, 
      deliveryAddress, 
      notes, 
      totalAmount, 
      deliveryFee 
    } = validation.data

    // Generate order number
    const orderNumber = `MBG-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`

    // Find a supplier that has the products
    const firstProductId = items[0].productId
    const availableSupplier = await db.supplierProduct.findFirst({
      where: {
        productId: firstProductId,
        stock: { gt: 0 }
      },
      select: {
        supplierId: true
      }
    })

    const supplierId = availableSupplier?.supplierId || 'demo-supplier-001'

    // Create order with transaction
    const order = await db.$transaction(async (tx) => {
      // Create the order first
      const newOrder = await tx.order.create({
        data: {
          orderNumber,
          clientId,
          supplierId,
          totalAmount,
          deliveryFee,
          deliveryAddress,
          notes: notes || null,
          status: 'PENDING'
        }
      })

      // Create order items separately
      await tx.orderItem.createMany({
        data: items.map((item: any) => ({
          orderId: newOrder.id,
          productId: item.productId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          totalPrice: item.totalPrice,
          isExchange: item.isExchange || false
        }))
      })

      // Create delivery record
      await tx.delivery.create({
        data: {
          orderId: newOrder.id,
          status: 'ASSIGNED',
          deliveryAddress,
          notes: notes || null
        }
      })

      // Update supplier stock
      for (const item of items) {
        await tx.supplierProduct.updateMany({
          where: {
            supplierId,
            productId: item.productId
          },
          data: {
            stock: {
              decrement: item.quantity
            }
          }
        })
      }

      return newOrder
    })

    // Fetch the complete order with relations
    const completeOrder = await db.order.findUnique({
      where: { id: order.id },
      include: {
        client: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true
          }
        },
        supplier: {
          include: {
            user: {
              select: {
                name: true,
                phone: true
              }
            },
            brand: true
          }
        },
        orderItems: {
          include: {
            product: {
              include: {
                brand: true
              }
            }
          }
        },
        delivery: true
      }
    })

    // Emit new order notification via WebSocket
    if (global.socketHelpers) {
      global.socketHelpers.emitNewOrderNotification(supplierId, order.id, orderNumber)
    }

    res.status(201).json(completeOrder)
  } catch (error) {
    console.error('Error creating order:', error)
    res.status(500).json({ error: 'Failed to create order' })
  }
})

// Get specific order
router.get('/:id', async (req, res) => {
  try {
    const orderId = req.params.id

    const order = await db.order.findUnique({
      where: { id: orderId },
      include: {
        client: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            city: true
          }
        },
        supplier: {
          include: {
            user: {
              select: {
                name: true,
                phone: true
              }
            },
            brand: true
          }
        },
        orderItems: {
          include: {
            product: {
              include: {
                brand: true
              }
            }
          }
        },
        delivery: {
          select: {
            id: true,
            status: true,
            deliveryAgentId: true,
            pickupTime: true,
            deliveryTime: true,
            notes: true
          }
        }
      }
    })

    if (!order) {
      return res.status(404).json({ error: 'Order not found' })
    }

    res.json(order)
  } catch (error) {
    console.error('Error fetching order:', error)
    res.status(500).json({ error: 'Failed to fetch order' })
  }
})

// Update order status
router.patch('/:id', requireAuth(['SUPPLIER', 'ADMIN']), async (req, res) => {
  try {
    const orderId = req.params.id

    // Validate request body
    const validation = validateRequest(updateOrderStatusSchema, req.body)
    if (!validation.success) {
      return res.status(400).json({ error: validation.error })
    }

    const { status } = validation.data

    // Check if order exists
    const existingOrder = await db.order.findUnique({
      where: { id: orderId }
    })

    if (!existingOrder) {
      return res.status(404).json({ error: 'Order not found' })
    }

    // Update order status
    const updatedOrder = await db.order.update({
      where: { id: orderId },
      data: { status },
      include: {
        client: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true
          }
        },
        supplier: {
          include: {
            user: {
              select: {
                name: true,
                phone: true
              }
            },
            brand: true
          }
        },
        orderItems: {
          include: {
            product: {
              include: {
                brand: true
              }
            }
          }
        },
        delivery: true
      }
    })

    // Emit order status update via WebSocket
    if (global.socketHelpers) {
      global.socketHelpers.emitOrderUpdate(orderId, status)
    }

    res.json(updatedOrder)
  } catch (error) {
    console.error('Error updating order:', error)
    res.status(500).json({ error: 'Failed to update order' })
  }
})

export default router
