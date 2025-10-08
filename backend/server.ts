import express from 'express'
import cors from 'cors'
import { createServer } from 'http'
import { Server } from 'socket.io'
import { setupSocket } from './src/lib/socket'

// Import route handlers
import authRoutes from './src/routes/auth'
import userRoutes from './src/routes/users'
import brandRoutes from './src/routes/brands'
import productRoutes from './src/routes/products'
import orderRoutes from './src/routes/orders'
import adminRoutes from './src/routes/admin'
import supplierRoutes from './src/routes/supplier'
import healthRoutes from './src/routes/health'

const app = express()
const server = createServer(app)
const PORT = process.env.PORT || 5000

// CORS configuration
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}))

// Middleware
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true }))

// Routes
app.use('/api/auth', authRoutes)
app.use('/api/users', userRoutes)
app.use('/api/brands', brandRoutes)
app.use('/api/products', productRoutes)
app.use('/api/orders', orderRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/supplier', supplierRoutes)
app.use('/api/health', healthRoutes)

// Socket.IO setup
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    methods: ['GET', 'POST']
  }
})

const socketHelpers = setupSocket(io)

// Make socket helpers available globally
declare global {
  var socketHelpers: typeof socketHelpers | undefined
}
global.socketHelpers = socketHelpers

// Error handling middleware
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Error:', err)
  res.status(500).json({ error: 'Internal server error' })
})

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Route not found' })
})

server.listen(PORT, () => {
  console.log(`🚀 MBao Gas Bot Backend Server running on port ${PORT}`)
  console.log(`📡 Socket.IO server ready for connections`)
  console.log(`🌐 CORS enabled for: ${process.env.FRONTEND_URL || 'http://localhost:3000'}`)
})
