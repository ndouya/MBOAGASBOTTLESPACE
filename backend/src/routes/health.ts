import { Router } from 'express'
import { db } from '../lib/db'

const router = Router()

router.get('/', async (req, res) => {
  try {
    // Test database connection
    await db.user.count()
    
    res.json({ 
      status: "healthy",
      message: "MBao Gas Bot API is running",
      timestamp: new Date().toISOString(),
      database: "connected",
      version: "1.0.0"
    })
  } catch (error) {
    res.status(503).json({ 
      status: "unhealthy",
      message: "Database connection failed",
      timestamp: new Date().toISOString(),
      error: error instanceof Error ? error.message : "Unknown error"
    })
  }
})

export default router
