import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAuth } from '@/lib/auth'

export async function GET(request: NextRequest) {
  try {
    // Check authentication - only admins can access dashboard
    const authResult = await requireAuth(['ADMIN'])(request)
    if ('error' in authResult) {
      return NextResponse.json(
        { error: authResult.error },
        { status: authResult.status }
      )
    }

    // Get recent activities and system status
    const [
      recentOrders,
      recentUsers,
      systemStats,
      lowStockProducts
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
          },
          supplier: {
            include: {
              user: {
                select: {
                  name: true
                }
              }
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
      })),

      // Low stock products (stock < 10)
      db.supplierProduct.findMany({
        where: {
          stock: { lt: 10 },
          isActive: true
        },
        include: {
          product: {
            include: {
              brand: true
            }
          },
          supplier: {
            include: {
              user: {
                select: {
                  name: true
                }
              }
            }
          }
        },
        orderBy: { stock: 'asc' },
        take: 10
      })
    ])

    const dashboard = {
      systemStats,
      recentOrders,
      recentUsers,
      lowStockProducts,
      timestamp: new Date().toISOString()
    }

    return NextResponse.json(dashboard)
  } catch (error) {
    console.error('Error fetching dashboard data:', error)
    return NextResponse.json(
      { error: 'Failed to fetch dashboard data' },
      { status: 500 }
    )
  }
}
