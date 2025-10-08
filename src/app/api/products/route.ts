import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAuth } from '@/lib/auth'
import { validateRequest, createProductSchema } from '@/lib/validation'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const brandId = searchParams.get('brandId')
    const size = searchParams.get('size')

    const where: any = { isActive: true }
    if (brandId) where.brandId = brandId
    if (size) where.size = parseFloat(size)

    const products = await db.product.findMany({
      where,
      include: {
        brand: true
      },
      orderBy: [
        { size: 'asc' },
        { brandId: 'asc' }
      ]
    })

    return NextResponse.json(products)
  } catch (error) {
    console.error('Error fetching products:', error)
    return NextResponse.json(
      { error: 'Failed to fetch products' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { brandId, name, size, type, priceFull, priceEmpty, description, image } = body

    if (!brandId) {
      return NextResponse.json(
        { error: 'Brand ID is required' },
        { status: 400 }
      )
    }

    const product = await db.product.create({
      data: {
        brandId,
        name,
        size,
        type,
        priceFull,
        priceEmpty,
        description,
        image
      },
      include: {
        brand: true
      }
    })

    return NextResponse.json(product, { status: 201 })
  } catch (error) {
    console.error('Error creating product:', error)
    return NextResponse.json(
      { error: 'Failed to create product' },
      { status: 500 }
    )
  }
}