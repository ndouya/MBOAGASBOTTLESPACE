import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params
    const body = await request.json()
    const { stock, price } = body

    const updateData: any = {}
    if (stock !== undefined) updateData.stock = stock
    if (price !== undefined) updateData.price = price

    const supplierProduct = await db.supplierProduct.update({
      where: { id },
      data: updateData,
      include: {
        product: {
          include: {
            brand: true
          }
        }
      }
    })

    return NextResponse.json(supplierProduct)
  } catch (error) {
    console.error('Error updating supplier product:', error)
    return NextResponse.json(
      { error: 'Failed to update supplier product' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params

    await db.supplierProduct.delete({
      where: { id }
    })

    return NextResponse.json({ message: 'Supplier product deleted successfully' })
  } catch (error) {
    console.error('Error deleting supplier product:', error)
    return NextResponse.json(
      { error: 'Failed to delete supplier product' },
      { status: 500 }
    )
  }
}
