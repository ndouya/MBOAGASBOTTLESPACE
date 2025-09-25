# Backend Development Setup Guide

## 🚀 **Quick Start Backend Development**

### **Step 1: Initialize Backend Project**
```bash
cd /home/nduyz/Desktop/cursor/gas-delivery-platform
mkdir backend
cd backend
npm init -y
```

### **Step 2: Install Core Dependencies**
```bash
# Core server dependencies
npm install express cors helmet morgan dotenv
npm install jsonwebtoken bcryptjs
npm install socket.io
npm install multer

# Database
npm install pg sequelize
npm install redis

# Development dependencies
npm install -D nodemon concurrently
```

### **Step 3: Basic Server Structure**
```
📁 backend/
├── src/
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── orderController.js
│   │   ├── userController.js
│   │   └── chatController.js
│   ├── middleware/
│   │   ├── auth.js
│   │   ├── validation.js
│   │   └── errorHandler.js
│   ├── models/
│   │   ├── User.js
│   │   ├── Order.js
│   │   ├── OrderItem.js
│   │   └── Chat.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── orders.js
│   │   ├── users.js
│   │   └── chat.js
│   ├── services/
│   │   ├── authService.js
│   │   ├── orderService.js
│   │   ├── notificationService.js
│   │   └── locationService.js
│   ├── utils/
│   │   ├── database.js
│   │   ├── redis.js
│   │   └── helpers.js
│   └── app.js
├── config/
│   ├── database.js
│   └── redis.js
├── .env
├── .gitignore
├── package.json
└── server.js
```

## 📊 **Database Setup**

### **PostgreSQL Schema**
```sql
-- Create database
CREATE DATABASE gas_delivery;

-- Users table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    phone VARCHAR(15) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    name VARCHAR(255) NOT NULL,
    user_type VARCHAR(20) CHECK (user_type IN ('customer', 'agent')) NOT NULL,
    profile_image_url TEXT,
    is_verified BOOLEAN DEFAULT false,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Customer profiles
CREATE TABLE customer_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    addresses JSONB DEFAULT '[]',
    preferences JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Agent profiles
CREATE TABLE agent_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    vehicle_type VARCHAR(100),
    license_number VARCHAR(100),
    document_urls JSONB DEFAULT '{}',
    is_available BOOLEAN DEFAULT false,
    current_location JSONB,
    rating DECIMAL(3,2) DEFAULT 0.00,
    total_deliveries INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Orders
CREATE TABLE orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID REFERENCES users(id),
    agent_id UUID REFERENCES users(id),
    status VARCHAR(20) CHECK (status IN ('pending', 'assigned', 'picked_up', 'in_transit', 'delivered', 'cancelled')) DEFAULT 'pending',
    total_amount DECIMAL(10,2) NOT NULL,
    delivery_fee DECIMAL(10,2) NOT NULL,
    delivery_address JSONB NOT NULL,
    special_instructions TEXT,
    estimated_delivery TIMESTAMP,
    actual_delivery TIMESTAMP,
    cancellation_reason TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Order items
CREATE TABLE order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
    brand_name VARCHAR(100) NOT NULL,
    size VARCHAR(10) NOT NULL,
    quantity INTEGER NOT NULL,
    unit_price DECIMAL(10,2) NOT NULL,
    total_price DECIMAL(10,2) NOT NULL
);

-- Chat messages
CREATE TABLE chat_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
    sender_id UUID REFERENCES users(id),
    message TEXT NOT NULL,
    message_type VARCHAR(20) DEFAULT 'text',
    is_read BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Ratings
CREATE TABLE ratings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
    customer_id UUID REFERENCES users(id),
    agent_id UUID REFERENCES users(id),
    overall_rating INTEGER CHECK (overall_rating BETWEEN 1 AND 5),
    delivery_speed INTEGER CHECK (delivery_speed BETWEEN 1 AND 5),
    service_quality INTEGER CHECK (service_quality BETWEEN 1 AND 5),
    communication INTEGER CHECK (communication BETWEEN 1 AND 5),
    review_text TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Notifications
CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    type VARCHAR(50) NOT NULL,
    data JSONB DEFAULT '{}',
    is_read BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

## 🔧 **API Endpoints Structure**

### **Authentication Routes** (`/api/auth`)
```javascript
POST /register          # User registration
POST /login             # User login
POST /logout            # User logout
POST /refresh-token     # Refresh JWT token
POST /forgot-password   # Password reset request
POST /reset-password    # Password reset confirmation
GET  /profile           # Get user profile
PUT  /profile           # Update user profile
```

### **Order Routes** (`/api/orders`)
```javascript
GET    /                # Get user orders
POST   /                # Create new order
GET    /:id             # Get order details
PUT    /:id/status      # Update order status
DELETE /:id             # Cancel order
GET    /:id/tracking    # Get order tracking info
POST   /:id/rating      # Rate completed order
```

### **User Routes** (`/api/users`)
```javascript
GET    /customers       # Get all customers (admin)
GET    /agents          # Get available agents
PUT    /agents/status   # Update agent availability
GET    /agents/earnings # Get agent earnings
```

### **Chat Routes** (`/api/chat`)
```javascript
GET    /orders/:orderId/messages  # Get chat messages
POST   /orders/:orderId/messages  # Send message
PUT    /messages/:id/read         # Mark message as read
```

## 🔄 **Real-time Features (Socket.io)**

### **Socket Events**
```javascript
// Order tracking
'order:status_updated'    # Order status changes
'order:assigned'          # Order assigned to agent
'order:location_update'   # Agent location updates

// Chat
'message:new'             # New chat message
'message:read'            # Message read receipt

// Notifications
'notification:new'        # New notification
'agent:availability'      # Agent availability changes
```

## 🔐 **Environment Variables** (`.env`)
```bash
# Server
NODE_ENV=development
PORT=3000
API_VERSION=v1

# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=gas_delivery
DB_USER=your_username
DB_PASSWORD=your_password

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# JWT
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRES_IN=7d
REFRESH_TOKEN_SECRET=your-refresh-token-secret

# File Upload
AWS_ACCESS_KEY_ID=your-aws-key
AWS_SECRET_ACCESS_KEY=your-aws-secret
AWS_BUCKET_NAME=gas-delivery-uploads
AWS_REGION=us-east-1

# Notifications
FCM_SERVER_KEY=your-fcm-server-key
EXPO_ACCESS_TOKEN=your-expo-access-token

# Maps
GOOGLE_MAPS_API_KEY=your-google-maps-key
```

## 📱 **Mobile App Integration**

### **Update API Service in Apps**
Replace mock data in both apps' `src/services/api.js`:

```javascript
// Replace base URL
const BASE_URL = 'http://localhost:3000/api';

// Add real HTTP requests
const ApiService = {
  // Authentication
  async login(credentials) {
    const response = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials),
    });
    return response.json();
  },

  // Orders
  async createOrder(orderData) {
    const response = await fetch(`${BASE_URL}/orders`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${await getToken()}`,
      },
      body: JSON.stringify(orderData),
    });
    return response.json();
  },

  // Add other methods...
};
```

## 🚀 **Development Commands**

### **Start Development Server**
```bash
cd backend
npm run dev    # Start with nodemon
npm start      # Production start
```

### **Database Commands**
```bash
# Create database
createdb gas_delivery

# Run migrations
npm run migrate

# Seed data
npm run seed
```

## 📋 **Testing Strategy**

### **API Testing**
```bash
# Install testing dependencies
npm install -D jest supertest

# Test structure
tests/
├── auth.test.js
├── orders.test.js
├── users.test.js
└── helpers/
    └── testSetup.js
```

This guide provides everything needed to build a production-ready backend that integrates seamlessly with your existing mobile apps.
