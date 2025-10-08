import { Router } from 'express'
import { db } from '../lib/db'
import { requireAuth } from '../lib/auth'
import { validateRequest, createProductSchema } from '../lib/validation'

const router = Router()

// Get all products with filters
router.get('/', async (req, res) => {
  try {
    const { brandId, size } = req.query

    const where: any = { isActive: true }
    if (brandId) where.brandId = brandId
    if (size) where.size = parseFloat(size as string)

    const products = await db.product.findMany({
      where,
      include: {
        brand: true,
        _count: {
          select: { orderItems: true }
        }
      },
      orderBy: { name: 'asc' }
    })

    res.json(products)
  } catch (error) {
    console.error('Error fetching products:', error)
    res.status(500).json({ error: 'Failed to fetch products' })
  }
})

// Create new product (Admin only)
router.post('/', requireAuth(['ADMIN']), async (req, res) => {
  try {
    // Validate request body
    const validation = validateRequest(createProductSchema, req.body)
    if (!validation.success) {
      return res.status(400).json({ error: validation.error })
    }

    const { brandId, name, size, type, priceFull, priceEmpty, description, image } = validation.data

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

    res.status(201).json(product)
  } catch (error) {
    console.error('Error creating product:', error)
    res.status(500).json({ error: 'Failed to create product' })
  }
})

export default router
