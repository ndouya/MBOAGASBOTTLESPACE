import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAuth } from '@/lib/auth'

export async function GET(request: NextRequest) {
  try {
    // Check authentication - only admins can access analytics
    const authResult = await requireAuth(['ADMIN'])(request)
    if ('error' in authResult) {
      return NextResponse.json(
        { error: authResult.error },
        { status: authResult.status }
      )
    }
    // Get query parameters for date filtering
    const { searchParams } = new URL(request.url)
    const period = searchParams.get('period') || '30' // days
    const startDate = new Date()
    startDate.setDate(startDate.getDate() - parseInt(period))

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

    // Get order status distribution
    const orderStatusDistribution = await db.order.groupBy({
      by: ['status'],
      _count: {
        status: true
      }
    })

    // Get daily orders for the last 7 days
    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const date = new Date()
      date.setDate(date.getDate() - i)
      return date.toISOString().split('T')[0]
    }).reverse()

    const dailyOrders = await Promise.all(
      last7Days.map(async (date) => {
        const startOfDay = new Date(date + 'T00:00:00.000Z')
        const endOfDay = new Date(date + 'T23:59:59.999Z')
        
        const count = await db.order.count({
          where: {
            createdAt: {
              gte: startOfDay,
              lte: endOfDay
            }
          }
        })
        
        return {
          date,
          orders: count
        }
      })
    )

    // Get top products by order count
    const topProducts = await db.orderItem.groupBy({
      by: ['productId'],
      _count: {
        productId: true
      },
      _sum: {
        quantity: true
      },
      orderBy: {
        _count: {
          productId: 'desc'
        }
      },
      take: 5
    })

    // Get product details for top products
    const topProductsWithDetails = await Promise.all(
      topProducts.map(async (item) => {
        const product = await db.product.findUnique({
          where: { id: item.productId },
          include: {
            brand: true
          }
        })
        return {
          product,
          orderCount: item._count.productId,
          totalQuantity: item._sum.quantity
        }
      })
    )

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
          growth: '+5%' // Static for now
        }
      },
      orderStatusDistribution,
      dailyOrders,
      topProducts: topProductsWithDetails,
      period: parseInt(period)
    }

    return NextResponse.json(analytics)
  } catch (error) {
    console.error('Error fetching analytics:', error)
    return NextResponse.json(
      { error: 'Failed to fetch analytics data' },
      { status: 500 }
    )
  }
}
