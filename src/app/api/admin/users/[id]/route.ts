import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await db.user.findUnique({
      where: { id: params.id },
      include: {
        supplier: {
          include: {
            brand: true,
            supplierProducts: {
              include: {
                product: {
                  include: {
                    brand: true
                  }
                }
              }
            }
          }
        },
        clientOrders: {
          include: {
            orderItems: {
              include: {
                product: {
                  include: {
                    brand: true
                  }
                }
              }
            },
            supplier: {
              include: {
                user: {
                  select: {
                    name: true
                  }
                },
                brand: true
              }
            }
          },
          orderBy: { createdAt: 'desc' },
          take: 10
        }
      }
    }) as any

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(user)
  } catch (error) {
    console.error('Error fetching user:', error)
    return NextResponse.json(
      { error: 'Failed to fetch user' },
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
    const { name, email, phone, role, address, city, isActive } = body

    // Check if user exists
    const existingUser = await db.user.findUnique({
      where: { id: params.id }
    })

    if (!existingUser) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    // Check if email is being changed and if it's already taken
    if (email && email !== existingUser.email) {
      const emailExists = await db.user.findUnique({
        where: { email }
      })

      if (emailExists) {
        return NextResponse.json(
          { error: 'Email already exists' },
          { status: 400 }
        )
      }
    }

    // Update user
    const updatedUser = await db.user.update({
      where: { id: params.id },
      data: {
        ...(name && { name }),
        ...(email && { email }),
        ...(phone && { phone }),
        ...(role && { role }),
        ...(address && { address }),
        ...(city && { city }),
        ...(typeof isActive === 'boolean' && { isActive })
      },
      include: {
        supplier: {
          include: {
            brand: true
          }
        }
      }
    }) as any

    return NextResponse.json(updatedUser)
  } catch (error) {
    console.error('Error updating user:', error)
    return NextResponse.json(
      { error: 'Failed to update user' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Check if user exists
    const existingUser = await db.user.findUnique({
      where: { id: params.id },
      include: {
        clientOrders: true,
        supplier: {
          include: {
            orders: true
          }
        }
      }
    }) as any

    if (!existingUser) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    // Check if user has orders (soft delete instead of hard delete)
    const hasOrders = existingUser.clientOrders.length > 0 || 
                     (existingUser.supplier && existingUser.supplier.orders.length > 0)

    if (hasOrders) {
      // Soft delete - just deactivate the user
      const updatedUser = await db.user.update({
        where: { id: params.id },
        data: { isActive: false }
      })

      return NextResponse.json({
        message: 'User deactivated successfully (has existing orders)',
        user: updatedUser
      })
    } else {
      // Hard delete if no orders
      await db.user.delete({
        where: { id: params.id }
      })

      return NextResponse.json({
        message: 'User deleted successfully'
      })
    }
  } catch (error) {
    console.error('Error deleting user:', error)
    return NextResponse.json(
      { error: 'Failed to delete user' },
      { status: 500 }
    )
  }
}
