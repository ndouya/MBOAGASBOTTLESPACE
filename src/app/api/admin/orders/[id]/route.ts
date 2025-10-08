import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const order = await db.order.findUnique({
      where: { id: params.id },
      include: {
        client: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            address: true,
            city: true
          }
        },
        supplier: {
          include: {
            user: {
              select: {
                name: true,
                phone: true,
                email: true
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

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json()
    const { status, notes, deliveryAddress } = body

    // Check if order exists
    const existingOrder = await db.order.findUnique({
      where: { id: params.id },
      include: {
        delivery: true
      }
    })

    if (!existingOrder) {
      return NextResponse.json(
        { error: 'Order not found' },
        { status: 404 }
      )
    }

    // Update order and delivery in transaction
    const updatedOrder = await db.$transaction(async (tx) => {
      // Update order
      const order = await tx.order.update({
        where: { id: params.id },
        data: {
          ...(status && { status }),
          ...(notes && { notes }),
          ...(deliveryAddress && { deliveryAddress })
        }
      })

      // Update delivery status if order status changed
      if (status && existingOrder.delivery) {
        let deliveryStatus = existingOrder.delivery.status

        // Map order status to delivery status
        switch (status) {
          case 'CONFIRMED':
          case 'PREPARING':
            deliveryStatus = 'ASSIGNED'
            break
          case 'READY_FOR_DELIVERY':
            deliveryStatus = 'ASSIGNED'
            break
          case 'OUT_FOR_DELIVERY':
            deliveryStatus = 'IN_TRANSIT'
            break
          case 'DELIVERED':
            deliveryStatus = 'DELIVERED'
            break
          case 'CANCELLED':
            deliveryStatus = 'FAILED'
            break
        }

        await tx.delivery.update({
          where: { orderId: params.id },
          data: {
            status: deliveryStatus,
            ...(deliveryAddress && { deliveryAddress }),
            ...(status === 'OUT_FOR_DELIVERY' && { pickupTime: new Date() }),
            ...(status === 'DELIVERED' && { deliveryTime: new Date() })
          }
        })
      }

      return order
    })

    // Fetch updated order with relations
    const completeOrder = await db.order.findUnique({
      where: { id: params.id },
      include: {
        client: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            address: true,
            city: true
          }
        },
        supplier: {
          include: {
            user: {
              select: {
                name: true,
                phone: true,
                email: true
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

    return NextResponse.json(completeOrder)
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
    // Check if order exists
    const existingOrder = await db.order.findUnique({
      where: { id: params.id }
    })

    if (!existingOrder) {
      return NextResponse.json(
        { error: 'Order not found' },
        { status: 404 }
      )
    }

    // Only allow deletion of PENDING or CANCELLED orders
    if (!['PENDING', 'CANCELLED'].includes(existingOrder.status)) {
      return NextResponse.json(
        { error: 'Cannot delete order that is being processed or delivered' },
        { status: 400 }
      )
    }

    // Delete order (cascade will handle order items and delivery)
    await db.order.delete({
      where: { id: params.id }
    })

    return NextResponse.json({
      message: 'Order deleted successfully'
    })
  } catch (error) {
    console.error('Error deleting order:', error)
    return NextResponse.json(
      { error: 'Failed to delete order' },
      { status: 500 }
    )
  }
}
