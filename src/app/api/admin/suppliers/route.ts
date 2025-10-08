import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAuth } from '@/lib/auth'
import { validateRequest, createSupplierSchema } from '@/lib/validation'

export async function GET(request: NextRequest) {
  try {
    // Check authentication - only admins can manage suppliers
    const authResult = await requireAuth(['ADMIN'])(request)
    if ('error' in authResult) {
      return NextResponse.json(
        { error: authResult.error },
        { status: authResult.status }
      )
    }

    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const brandId = searchParams.get('brandId')
    const search = searchParams.get('search')
    const status = searchParams.get('status')

    const skip = (page - 1) * limit
    
    // Build where clause
    const where: any = {}
    
    if (brandId && brandId !== 'ALL') {
      where.brandId = brandId
    }
    
    if (status === 'active') {
      where.isActive = true
    } else if (status === 'inactive') {
      where.isActive = false
    }
    
    if (search) {
      where.OR = [
        { companyName: { contains: search, mode: 'insensitive' } },
        { user: { name: { contains: search, mode: 'insensitive' } } },
        { user: { email: { contains: search, mode: 'insensitive' } } }
      ]
    }

    // Get suppliers with pagination
    const [suppliers, totalCount] = await Promise.all([
      db.supplier.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              phone: true,
              city: true,
              isActive: true
            }
          },
          brand: true,
          _count: {
            orders: true,
            supplierProducts: true
          }
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit
      }),
      db.supplier.count({ where })
    ])

    const totalPages = Math.ceil(totalCount / limit)

    return NextResponse.json({
      suppliers,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1
      }
    })
  } catch (error) {
    console.error('Error fetching suppliers:', error)
    return NextResponse.json(
      { error: 'Failed to fetch suppliers' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    // Check authentication - only admins can create suppliers
    const authResult = await requireAuth(['ADMIN'])(request)
    if ('error' in authResult) {
      return NextResponse.json(
        { error: authResult.error },
        { status: authResult.status }
      )
    }

    const body = await request.json()
    
    // Validate request body
    const validation = validateRequest(createSupplierSchema, body)
    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error },
        { status: 400 }
      )
    }

    const { userId, companyName, brandId, latitude, longitude } = validation.data

    // Check if user exists and is not already a supplier
    const user = await db.user.findUnique({
      where: { id: userId },
      include: { supplier: true }
    })

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    if (user.supplier) {
      return NextResponse.json(
        { error: 'User is already a supplier' },
        { status: 400 }
      )
    }

    // Create supplier
    const supplier = await db.supplier.create({
      data: {
        userId,
        companyName,
        brandId,
        latitude,
        longitude
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            city: true
          }
        },
        brand: true
      }
    })

    return NextResponse.json(supplier, { status: 201 })
  } catch (error) {
    console.error('Error creating supplier:', error)
    return NextResponse.json(
      { error: 'Failed to create supplier' },
      { status: 500 }
    )
  }
}
