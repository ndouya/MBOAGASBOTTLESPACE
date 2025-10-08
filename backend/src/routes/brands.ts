import { Router } from 'express'
import { db } from '../lib/db'
import { requireAuth } from '../lib/auth'
import { validateRequest, createBrandSchema } from '../lib/validation'

const router = Router()

// Get all brands
router.get('/', async (req, res) => {
  try {
    const brands = await db.brand.findMany({
      where: { isActive: true },
      include: {
        _count: {
          select: { products: true }
        }
      },
      orderBy: { name: 'asc' }
    })

    res.json(brands)
  } catch (error) {
    console.error('Error fetching brands:', error)
    res.status(500).json({ error: 'Failed to fetch brands' })
  }
})

// Create new brand (Admin only)
router.post('/', requireAuth(['ADMIN']), async (req, res) => {
  try {
    // Validate request body
    const validation = validateRequest(createBrandSchema, req.body)
    if (!validation.success) {
      return res.status(400).json({ error: validation.error })
    }

    const { name, logo, description } = validation.data

    const brand = await db.brand.create({
      data: {
        name,
        logo,
        description
      }
    })

    res.status(201).json(brand)
  } catch (error) {
    console.error('Error creating brand:', error)
    res.status(500).json({ error: 'Failed to create brand' })
  }
})

export default router
