import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAuth } from '@/lib/auth'
import { validateRequest, createOrderSchema } from '@/lib/validation'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const clientId = searchParams.get('clientId')
    const supplierId = searchParams.get('supplierId')
    const status = searchParams.get('status')
    const limit = parseInt(searchParams.get('limit') || '50')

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
      take: limit
    })

    return NextResponse.json(orders)
  } catch (error) {
    console.error('Error fetching orders:', error)
    return NextResponse.json(
      { error: 'Failed to fetch orders' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    // Check authentication
    const authResult = await requireAuth(['CLIENT', 'ADMIN'])(request)
    if ('error' in authResult) {
      return NextResponse.json(
        { error: authResult.error },
        { status: authResult.status }
      )
    }

    const body = await request.json()
    
    // Validate request body
    const validation = validateRequest(createOrderSchema, body)
    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error },
        { status: 400 }
      )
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

    // For demo, find a supplier that has the products
    // In production, this would be more sophisticated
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

    // Create order with transaction to ensure data consistency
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

      // Update supplier stock (decrease for ordered items)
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

    return NextResponse.json(completeOrder, { status: 201 })
  } catch (error) {
    console.error('Error creating order:', error)
    return NextResponse.json(
      { error: 'Failed to create order' },
      { status: 500 }
    )
  }
}