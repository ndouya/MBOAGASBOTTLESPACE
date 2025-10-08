import { Router } from 'express'
import { db } from '../lib/db'
import { verifyPassword, generateToken, hashPassword } from '../lib/auth'
import { validateRequest, loginSchema, createUserSchema } from '../lib/validation'

const router = Router()

// Login endpoint
router.post('/login', async (req, res) => {
  try {
    // Validate request body
    const validation = validateRequest(loginSchema, req.body)
    if (!validation.success) {
      return res.status(400).json({ error: validation.error })
    }

    const { email, password } = validation.data

    // Find user by email
    const user = await db.user.findUnique({
      where: { email, isActive: true }
    })

    if (!user || !user.password) {
      return res.status(401).json({ error: 'Invalid credentials' })
    }

    // Verify password
    const isValidPassword = await verifyPassword(password, user.password)
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid credentials' })
    }

    // Generate token
    const token = generateToken(user)

    // Return user data (without password) and token
    const { password: _, ...userWithoutPassword } = user
    
    res.json({
      user: userWithoutPassword,
      token,
      message: 'Login successful'
    })

  } catch (error) {
    console.error('Login error:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// Register endpoint
router.post('/register', async (req, res) => {
  try {
    // Validate request body
    const validation = validateRequest(createUserSchema, req.body)
    if (!validation.success) {
      return res.status(400).json({ error: validation.error })
    }

    const { email, password, name, phone, role, address, city, latitude, longitude } = validation.data

    // Check if user already exists
    const existingUser = await db.user.findUnique({
      where: { email }
    })

    if (existingUser) {
      return res.status(409).json({ error: 'User with this email already exists' })
    }

    // Hash password
    const hashedPassword = await hashPassword(password)

    // Create user
    const user = await db.user.create({
      data: {
        email,
        password: hashedPassword,
        name,
        phone,
        role,
        address,
        city,
        latitude,
        longitude
      }
    })

    // Generate token
    const token = generateToken(user)

    // Return user data (without password) and token
    const { password: _, ...userWithoutPassword } = user
    
    res.status(201).json({
      user: userWithoutPassword,
      token,
      message: 'Registration successful'
    })

  } catch (error) {
    console.error('Registration error:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// Get current user profile
router.get('/me', async (req, res) => {
  try {
    const user = (req as any).user
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' })
    }

    res.json({ user })
  } catch (error) {
    console.error('Get user profile error:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})

export default router
