import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    // Check database connection
    let dbStatus = 'offline'
    let dbLatency = 0
    
    try {
      const start = Date.now()
      await db.$queryRaw`SELECT 1`
      dbLatency = Date.now() - start
      dbStatus = 'online'
    } catch (error) {
      console.error('Database connection error:', error)
    }

    // Get system statistics
    const [
      totalUsers,
      totalOrders,
      totalProducts,
      totalSuppliers,
      activeOrders,
      pendingOrders,
      deliveredOrders
    ] = await Promise.all([
      db.user.count(),
      db.order.count(),
      db.product.count(),
      db.supplier.count({ where: { isActive: true } }),
      db.order.count({
        where: {
          status: {
            in: ['CONFIRMED', 'PREPARING', 'READY_FOR_DELIVERY', 'OUT_FOR_DELIVERY']
          }
        }
      }),
      db.order.count({ where: { status: 'PENDING' } }),
      db.order.count({ where: { status: 'DELIVERED' } })
    ])

    // Calculate system health score
    const healthScore = dbStatus === 'online' ? 95 : 0

    // Mock external service statuses (in production, these would be real checks)
    const systemStatus = {
      database: {
        status: dbStatus,
        latency: dbLatency,
        lastChecked: new Date().toISOString()
      },
      api: {
        status: 'healthy',
        uptime: '99.9%',
        lastChecked: new Date().toISOString()
      },
      paymentGateway: {
        status: 'connected',
        provider: 'MTN Mobile Money',
        lastChecked: new Date().toISOString()
      },
      smsService: {
        status: 'limited',
        provider: 'Twilio',
        lastChecked: new Date().toISOString(),
        note: 'Rate limited - 100 SMS per hour'
      },
      storage: {
        status: 'healthy',
        usage: '45%',
        lastChecked: new Date().toISOString()
      }
    }

    const statistics = {
      users: {
        total: totalUsers,
        active: totalUsers, // Assuming all users are active for now
        growth: '+12%' // Mock growth rate
      },
      orders: {
        total: totalOrders,
        active: activeOrders,
        pending: pendingOrders,
        delivered: deliveredOrders,
        successRate: totalOrders > 0 ? ((deliveredOrders / totalOrders) * 100).toFixed(1) + '%' : '0%'
      },
      products: {
        total: totalProducts,
        active: totalProducts // Assuming all products are active
      },
      suppliers: {
        total: totalSuppliers,
        active: totalSuppliers
      }
    }

    const settings = {
      delivery: {
        standardFee: 2500,
        freeDeliveryThreshold: 50000,
        maxDeliveryDistance: 25,
        currency: 'FCFA'
      },
      business: {
        hours: {
          weekdays: '8:00 AM - 8:00 PM',
          weekend: '10:00 AM - 6:00 PM'
        },
        supportPhone: '+237 6XX XXX XXX',
        supportEmail: 'support@mboagas.cm'
      },
      platform: {
        version: '1.0.0',
        environment: process.env.NODE_ENV || 'development',
        lastUpdated: '2025-01-08'
      }
    }

    return NextResponse.json({
      systemStatus,
      statistics,
      settings,
      healthScore,
      timestamp: new Date().toISOString()
    })
  } catch (error) {
    console.error('Error fetching system status:', error)
    return NextResponse.json(
      { error: 'Failed to fetch system status' },
      { status: 500 }
    )
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { type, settings } = body

    // This is a mock implementation for updating system settings
    // In a real application, you would update configuration files or database settings
    
    if (type === 'delivery' && settings) {
      // Mock updating delivery settings
      console.log('Updating delivery settings:', settings)
      
      return NextResponse.json({
        message: 'Delivery settings updated successfully',
        settings
      })
    }

    if (type === 'business' && settings) {
      // Mock updating business settings
      console.log('Updating business settings:', settings)
      
      return NextResponse.json({
        message: 'Business settings updated successfully',
        settings
      })
    }

    return NextResponse.json(
      { error: 'Invalid settings type' },
      { status: 400 }
    )
  } catch (error) {
    console.error('Error updating system settings:', error)
    return NextResponse.json(
      { error: 'Failed to update system settings' },
      { status: 500 }
    )
  }
}
