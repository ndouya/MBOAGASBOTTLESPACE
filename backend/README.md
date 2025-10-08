# MBao Gas Bot - Backend API Server

A standalone Express.js backend server for the MBao Gas Bot application.

## 🚀 Quick Start

### Prerequisites
- Node.js (v18+)
- MySQL database
- npm or yarn

### Installation

1. **Install dependencies:**
```bash
npm install
```

2. **Setup environment:**
```bash
cp env.example .env
# Edit .env with your database credentials
```

3. **Setup database:**
```bash
npm run db:generate
npm run db:push
npm run db:seed
```

4. **Start development server:**
```bash
npm run dev
```

The backend server will run on `http://localhost:5000`

## 📡 API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration
- `GET /api/auth/me` - Get current user

### Core Resources
- `GET /api/brands` - Get all brands
- `GET /api/products` - Get all products
- `GET /api/orders` - Get orders
- `POST /api/orders` - Create new order

### Admin (Requires ADMIN role)
- `GET /api/admin/analytics` - System analytics
- `GET /api/admin/users` - User management
- `GET /api/admin/dashboard` - Dashboard data

### Supplier (Requires SUPPLIER role)
- `GET /api/supplier/dashboard` - Supplier dashboard
- `GET /api/supplier/orders` - Supplier orders

### Health Check
- `GET /api/health` - Server health status

## 🔌 WebSocket Events

The server includes Socket.IO for real-time features:

- **Order tracking** - Live order status updates
- **Inventory updates** - Real-time stock changes
- **Notifications** - Instant alerts for suppliers

## 🗄️ Database

Uses Prisma ORM with MySQL for data management.

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run db:generate` - Generate Prisma client
- `npm run db:push` - Push schema to database
- `npm run db:migrate` - Run database migrations
- `npm run db:seed` - Seed database with sample data

## 🔧 Configuration

Environment variables:
- `DATABASE_URL` - MySQL connection string
- `PORT` - Server port (default: 5000)
- `FRONTEND_URL` - Frontend URL for CORS
- `NODE_ENV` - Environment (development/production)

## 🔐 Authentication

Uses token-based authentication with role-based access control:
- **CLIENT** - Can create orders
- **SUPPLIER** - Can manage orders and inventory
- **ADMIN** - Full system access
- **DELIVERY_AGENT** - Can update delivery status

## 📊 Features

- ✅ RESTful API with Express.js
- ✅ Real-time WebSocket communication
- ✅ Role-based authentication
- ✅ Input validation with Zod
- ✅ Database ORM with Prisma
- ✅ CORS configuration
- ✅ Error handling middleware
- ✅ Health monitoring

## 🌐 Frontend Integration

This backend is designed to work with the Next.js frontend. Update your frontend API calls to point to `http://localhost:5000/api` instead of `/api`.

Example:
```javascript
// Before (Next.js API routes)
fetch('/api/auth/login', { ... })

// After (Express backend)
fetch('http://localhost:5000/api/auth/login', { ... })
```
