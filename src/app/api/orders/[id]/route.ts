import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAuth } from '@/lib/auth'
import { validateRequest, updateOrderStatusSchema } from '@/lib/validation'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const orderId = params.id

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
      return NextResponse.json(
        { error: 'Order not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(order)
  } catch (error) {
    console.error('Error fetching order:', error)
    return NextResponse.json(
      { error: 'Failed to fetch order' },
      { status: 500 }
    )
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Check authentication - suppliers and admins can update orders
    const authResult = await requireAuth(['SUPPLIER', 'ADMIN'])(request)
    if ('error' in authResult) {
      return NextResponse.json(
        { error: authResult.error },
        { status: authResult.status }
      )
    }

    const orderId = params.id
    const body = await request.json()

    // Validate request body
    const validation = validateRequest(updateOrderStatusSchema, body)
    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error },
        { status: 400 }
      )
    }

    const { status } = validation.data

    // Check if order exists
    const existingOrder = await db.order.findUnique({
      where: { id: orderId }
    })

    if (!existingOrder) {
      return NextResponse.json(
        { error: 'Order not found' },
        { status: 404 }
      )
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

    return NextResponse.json(updatedOrder)
  } catch (error) {
    console.error('Error updating order:', error)
    return NextResponse.json(
      { error: 'Failed to update order' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Check authentication - only admins can delete orders
    const authResult = await requireAuth(['ADMIN'])(request)
    if ('error' in authResult) {
      return NextResponse.json(
        { error: authResult.error },
        { status: authResult.status }
      )
    }

    const orderId = params.id

    // Check if order exists
    const existingOrder = await db.order.findUnique({
      where: { id: orderId }
    })

    if (!existingOrder) {
      return NextResponse.json(
        { error: 'Order not found' },
        { status: 404 }
      )
    }

    // Delete order (cascade will handle related records)
    await db.order.delete({
      where: { id: orderId }
    })

    return NextResponse.json(
      { message: 'Order deleted successfully' },
      { status: 200 }
    )
  } catch (error) {
    console.error('Error deleting order:', error)
    return NextResponse.json(
      { error: 'Failed to delete order' },
      { status: 500 }
    )
  }
}
