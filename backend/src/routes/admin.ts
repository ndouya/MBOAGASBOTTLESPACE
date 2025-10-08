import { Router } from 'express'
import { db } from '../lib/db'
import { requireAuth } from '../lib/auth'

const router = Router()

// All admin routes require ADMIN role
router.use(requireAuth(['ADMIN']))

// Get analytics data
router.get('/analytics', async (req, res) => {
  try {
    const { period = '30' } = req.query
    const startDate = new Date()
    startDate.setDate(startDate.getDate() - parseInt(period as string))

    // Get total users count and growth
    const totalUsers = await db.user.count()
    const previousPeriodUsers = await db.user.count({
      where: {
        createdAt: {
          lt: startDate
        }
      }
    })
    const newUsers = totalUsers - previousPeriodUsers
    const userGrowth = previousPeriodUsers > 0 ? ((newUsers / previousPeriodUsers) * 100).toFixed(1) : '100'

    // Get total orders count and growth
    const totalOrders = await db.order.count()
    const previousPeriodOrders = await db.order.count({
      where: {
        createdAt: {
          lt: startDate
        }
      }
    })
    const newOrders = totalOrders - previousPeriodOrders
    const orderGrowth = previousPeriodOrders > 0 ? ((newOrders / previousPeriodOrders) * 100).toFixed(1) : '100'

    // Get revenue data
    const revenueResult = await db.order.aggregate({
      _sum: {
        totalAmount: true
      },
      where: {
        status: {
          in: ['DELIVERED', 'OUT_FOR_DELIVERY', 'READY_FOR_DELIVERY']
        }
      }
    })
    
    const previousRevenueResult = await db.order.aggregate({
      _sum: {
        totalAmount: true
      },
      where: {
        status: {
          in: ['DELIVERED', 'OUT_FOR_DELIVERY', 'READY_FOR_DELIVERY']
        },
        createdAt: {
          lt: startDate
        }
      }
    })

    const totalRevenue = revenueResult._sum.totalAmount || 0
    const previousRevenue = previousRevenueResult._sum.totalAmount || 0
    const revenueGrowth = previousRevenue > 0 ? (((totalRevenue - previousRevenue) / previousRevenue) * 100).toFixed(1) : '100'

    // Get active suppliers count
    const activeSuppliers = await db.supplier.count({
      where: {
        isActive: true
      }
    })

    const analytics = {
      stats: {
        totalUsers: {
          value: totalUsers,
          growth: `+${userGrowth}%`
        },
        totalOrders: {
          value: totalOrders,
          growth: `+${orderGrowth}%`
        },
        revenue: {
          value: totalRevenue,
          growth: `+${revenueGrowth}%`,
          formatted: `${(totalRevenue / 1000).toFixed(1)}K FCFA`
        },
        activeSuppliers: {
          value: activeSuppliers,
          growth: '+5%'
        }
      },
      period: parseInt(period as string)
    }

    res.json(analytics)
  } catch (error) {
    console.error('Error fetching analytics:', error)
    res.status(500).json({ error: 'Failed to fetch analytics data' })
  }
})

// Get users with pagination
router.get('/users', async (req, res) => {
  try {
    const { page = '1', limit = '10', role, search, status } = req.query

    const skip = (parseInt(page as string) - 1) * parseInt(limit as string)
    
    // Build where clause
    const where: any = {}
    
    if (role && role !== 'ALL') {
      where.role = role
    }
    
    if (status === 'active') {
      where.isActive = true
    } else if (status === 'inactive') {
      where.isActive = false
    }
    
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search, mode: 'insensitive' } }
      ]
    }

    // Get users with pagination
    const [users, totalCount] = await Promise.all([
      db.user.findMany({
        where,
        select: {
          id: true,
          email: true,
          name: true,
          phone: true,
          role: true,
          city: true,
          isActive: true,
          createdAt: true
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: parseInt(limit as string)
      }),
      db.user.count({ where })
    ])

    const totalPages = Math.ceil(totalCount / parseInt(limit as string))

    res.json({
      users,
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
    console.error('Error fetching users:', error)
    res.status(500).json({ error: 'Failed to fetch users' })
  }
})

// Get dashboard data
router.get('/dashboard', async (req, res) => {
  try {
    const [
      recentOrders,
      recentUsers,
      systemStats
    ] = await Promise.all([
      // Recent orders (last 10)
      db.order.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: {
          client: {
            select: {
              name: true,
              email: true
            }
          }
        }
      }),

      // Recent users (last 10)
      db.user.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          createdAt: true,
          isActive: true
        }
      }),

      // System stats
      Promise.all([
        db.user.count(),
        db.order.count(),
        db.supplier.count({ where: { isActive: true } }),
        db.product.count({ where: { isActive: true } })
      ]).then(([users, orders, suppliers, products]) => ({
        totalUsers: users,
        totalOrders: orders,
        activeSuppliers: suppliers,
        activeProducts: products
      }))
    ])

    const dashboard = {
      systemStats,
      recentOrders,
      recentUsers,
      timestamp: new Date().toISOString()
    }

    res.json(dashboard)
  } catch (error) {
    console.error('Error fetching dashboard data:', error)
    res.status(500).json({ error: 'Failed to fetch dashboard data' })
  }
})

export default router
