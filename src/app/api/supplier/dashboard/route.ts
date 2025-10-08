import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAuth } from '@/lib/auth'

export async function GET(request: NextRequest) {
  try {
    // Check authentication - only suppliers can access their dashboard
    const authResult = await requireAuth(['SUPPLIER'])(request)
    if ('error' in authResult) {
      return NextResponse.json(
        { error: authResult.error },
        { status: authResult.status }
      )
    }

    const { user } = authResult

    // Get supplier info
    const supplier = await db.supplier.findUnique({
      where: { userId: user.id },
      include: {
        brand: true
      }
    })

    if (!supplier) {
      return NextResponse.json(
        { error: 'Supplier profile not found' },
        { status: 404 }
      )
    }

    const [
      pendingOrders,
      recentOrders,
      inventoryStats,
      lowStockProducts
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
      }),

      // Low stock products (stock < 5)
      db.supplierProduct.findMany({
        where: {
          supplierId: supplier.id,
          stock: { lt: 5 },
          isActive: true
        },
        include: {
          product: {
            include: {
              brand: true
            }
          }
        },
        orderBy: { stock: 'asc' }
      })
    ])

    const dashboard = {
      supplier,
      stats: {
        pendingOrdersCount: pendingOrders.length,
        totalProducts: inventoryStats._count.id || 0,
        totalStock: inventoryStats._sum.stock || 0,
        lowStockCount: lowStockProducts.length
      },
      pendingOrders,
      recentOrders,
      lowStockProducts,
      timestamp: new Date().toISOString()
    }

    return NextResponse.json(dashboard)
  } catch (error) {
    console.error('Error fetching supplier dashboard:', error)
    return NextResponse.json(
      { error: 'Failed to fetch dashboard data' },
      { status: 500 }
    )
  }
}
