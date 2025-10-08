import { Router } from 'express'
import { db } from '../lib/db'
import { requireAuth } from '../lib/auth'

const router = Router()

// Get user by ID
router.get('/:id', async (req, res) => {
  try {
    const userId = req.params.id

    const user = await db.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        role: true,
        address: true,
        city: true,
        latitude: true,
        longitude: true,
        isActive: true,
        createdAt: true,
        updatedAt: true
      }
    })

    if (!user) {
      return res.status(404).json({ error: 'User not found' })
    }

    res.json(user)
  } catch (error) {
    console.error('Error fetching user:', error)
    res.status(500).json({ error: 'Failed to fetch user' })
  }
})

// Update user profile
router.patch('/:id', requireAuth(), async (req, res) => {
  try {
    const userId = req.params.id
    const currentUser = (req as any).user

    // Users can only update their own profile, unless they're admin
    if (currentUser.id !== userId && currentUser.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Insufficient permissions' })
    }

    const { name, phone, address, city, latitude, longitude } = req.body

    const updatedUser = await db.user.update({
      where: { id: userId },
      data: {
        name,
        phone,
        address,
        city,
        latitude,
        longitude
      },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        role: true,
        address: true,
        city: true,
        latitude: true,
        longitude: true,
        isActive: true,
        createdAt: true,
        updatedAt: true
      }
    })

    res.json(updatedUser)
  } catch (error) {
    console.error('Error updating user:', error)
    res.status(500).json({ error: 'Failed to update user' })
  }
})

export default router
