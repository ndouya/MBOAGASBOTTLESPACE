import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const supplierId = searchParams.get('supplierId')
    const brandId = searchParams.get('brandId')

    if (!supplierId) {
      return NextResponse.json(
        { error: 'Supplier ID is required' },
        { status: 400 }
      )
    }

    const where: any = { supplierId }
    if (brandId) {
      where.product = { brandId }
    }

    const inventory = await db.supplierProduct.findMany({
      where,
      include: {
        product: {
          include: {
            brand: true
          }
        }
      },
      orderBy: [
        { product: { brand: { name: 'asc' } } },
        { product: { size: 'asc' } }
      ]
    })

    return NextResponse.json(inventory)
  } catch (error) {
    console.error('Error fetching supplier inventory:', error)
    return NextResponse.json(
      { error: 'Failed to fetch inventory' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { supplierId, productId, stock = 0, price } = body

    if (!supplierId || !productId) {
      return NextResponse.json(
        { error: 'Supplier ID and Product ID are required' },
        { status: 400 }
      )
    }

    // Check if the supplier product already exists
    const existingSupplierProduct = await db.supplierProduct.findUnique({
      where: {
        supplierId_productId: {
          supplierId,
          productId
        }
      }
    })

    if (existingSupplierProduct) {
      return NextResponse.json(
        { error: 'Product already exists in supplier inventory' },
        { status: 409 }
      )
    }

    const supplierProduct = await db.supplierProduct.create({
      data: {
        supplierId,
        productId,
        stock,
        price
      },
      include: {
        product: {
          include: {
            brand: true
          }
        }
      }
    })

    return NextResponse.json(supplierProduct, { status: 201 })
  } catch (error) {
    console.error('Error creating supplier product:', error)
    return NextResponse.json(
      { error: 'Failed to create supplier product' },
      { status: 500 }
    )
  }
}
