import { Router } from 'express'
import { db } from '../lib/db'
import { requireAuth } from '../lib/auth'

const router = Router()

// All supplier routes require SUPPLIER role
router.use(requireAuth(['SUPPLIER']))

// Get supplier dashboard
router.get('/dashboard', async (req, res) => {
  try {
    const user = (req as any).user

    // Get supplier info
    const supplier = await db.supplier.findUnique({
      where: { userId: user.id },
      include: {
        brand: true
      }
    })

    if (!supplier) {
      return res.status(404).json({ error: 'Supplier profile not found' })
    }

    const [
      pendingOrders,
      recentOrders,
      inventoryStats
    ] = await Promise.all([
      // Pending orders for this supplier
      db.order.findMany({
        where: {
          supplierId: supplier.id,
          status: { in: ['PENDING', 'CONFIRMED'] }
        },
        include: {
          client: {
            select: {
              name: true,
              phone: true,
              city: true
            }
          }
        },
        orderBy: { createdAt: 'desc' },
        take: 10
      }),

      // Recent orders (last 10)
      db.order.findMany({
        where: { supplierId: supplier.id },
        include: {
          client: {
            select: {
              name: true,
              phone: true
            }
          }
        },
        orderBy: { createdAt: 'desc' },
        take: 10
      }),

      // Inventory statistics
      db.supplierProduct.aggregate({
        where: { supplierId: supplier.id },
        _count: { id: true },
        _sum: { stock: true }
      })
    ])

    const dashboard = {
      supplier,
      stats: {
        pendingOrdersCount: pendingOrders.length,
        totalProducts: inventoryStats._count.id || 0,
        totalStock: inventoryStats._sum.stock || 0
      },
      pendingOrders,
      recentOrders,
      timestamp: new Date().toISOString()
    }

    res.json(dashboard)
  } catch (error) {
    console.error('Error fetching supplier dashboard:', error)
    res.status(500).json({ error: 'Failed to fetch dashboard data' })
  }
})

// Get supplier orders
router.get('/orders', async (req, res) => {
  try {
    const user = (req as any).user
    const { status, page = '1', limit = '20' } = req.query

    // Get supplier info
    const supplier = await db.supplier.findUnique({
      where: { userId: user.id }
    })

    if (!supplier) {
      return res.status(404).json({ error: 'Supplier profile not found' })
    }

    const skip = (parseInt(page as string) - 1) * parseInt(limit as string)
    const where: any = { supplierId: supplier.id }
    
    if (status) {
      where.status = status
    }

    // Get orders with pagination
    const [orders, totalCount] = await Promise.all([
      db.order.findMany({
        where,
        include: {
          client: {
            select: {
              id: true,
              name: true,
              email: true,
              phone: true,
              city: true,
              address: true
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
          }
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: parseInt(limit as string)
      }),
      db.order.count({ where })
    ])

    const totalPages = Math.ceil(totalCount / parseInt(limit as string))

    res.json({
      orders,
      pagination: {
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        totalCount,
        totalPages,
        hasNext: parseInt(page as string) < totalPages,
        hasPrev: parseInt(page as string) > 1
      }
    })
  } catch (error) {
    console.error('Error fetching supplier orders:', error)
    res.status(500).json({ error: 'Failed to fetch orders' })
  }
})

export default router
