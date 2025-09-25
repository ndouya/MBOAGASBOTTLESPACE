# MboaGasBottleSpace Backend - Frontend Integration Guide

## 🚀 Quick Start

Your backend is now fully configured to support all your frontend applications:
- **Customer App** (React Native Expo)
- **Delivery Agent App** (React Native Expo) 
- **Supplier Web App** (React.js)
- **Admin Web App** (React.js)

## 📱 Frontend App Ports & URLs

| App | Technology | Port | URL |
|-----|------------|------|-----|
| Admin Web App | React.js | 3000 | http://localhost:3000 |
| Supplier Web App | React.js | 3001 | http://localhost:3001 |
| Customer App | React Native Expo | 8082/8083 | http://localhost:8082 |
| Delivery Agent App | React Native Expo | 8081 | http://localhost:8081 |
| Backend API | Node.js/Express | 5000 | http://localhost:5000 |

## 🔧 Backend Setup

### 1. Environment Configuration
```bash
# Copy environment template
cp .env.example .env

# Update .env with your settings
DATABASE_URL="mysql://username:password@localhost:3306/mboagasbottlespace"
JWT_SECRET="your_super_secret_jwt_key_here"
ALLOWED_ORIGINS="http://localhost:3000,http://localhost:3001,http://localhost:8081,http://localhost:8082,http://localhost:8083"
```

### 2. Database Setup
```bash
# Install dependencies
npm install

# Generate Prisma client
npm run db:generate

# Run database migrations
npm run db:migrate

# Seed database (optional)
npm run db:seed
```

### 3. Start Backend Server
```bash
# Development mode
npm run dev

# Production mode
npm start
```

## 📡 API Endpoints Overview

### Authentication & Users
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/users/profile` - Get user profile
- `PUT /api/users/profile` - Update user profile

### Customer App APIs
- `GET /api/customer/dashboard` - Customer dashboard data
- `POST /api/customer/register` - Customer registration
- `POST /api/customer/login` - Customer login
- `GET /api/products` - Browse products
- `POST /api/orders` - Create order
- `GET /api/orders` - Get customer orders
- `PUT /api/orders/:id/status` - Update order status

### Supplier Web App APIs
- `GET /api/supplier/dashboard` - Supplier dashboard
- `GET /api/supplier/profile` - Get supplier profile
- `PUT /api/supplier/profile` - Update supplier profile
- `GET /api/supplier/products` - Get supplier products
- `POST /api/supplier/products` - Add new product
- `PUT /api/supplier/products/:id` - Update product
- `DELETE /api/supplier/products/:id` - Delete product
- `GET /api/supplier/orders` - Get supplier orders
- `GET /api/supplier/reports` - Get supplier reports

### Delivery Agent App APIs
- `GET /api/agent/dashboard` - Agent dashboard
- `GET /api/agent/profile` - Get agent profile
- `PUT /api/agent/profile` - Update agent profile
- `PUT /api/agent/availability` - Update availability status
- `GET /api/agent/jobs/available` - Get available delivery jobs
- `POST /api/agent/jobs/:orderId/accept` - Accept delivery job
- `GET /api/agent/orders` - Get assigned orders
- `PUT /api/agent/orders/:orderId/status` - Update delivery status
- `GET /api/agent/earnings` - Get earnings report

### Location & Maps (React Leaflet)
- `POST /api/location/geocode` - Convert address to coordinates
- `POST /api/location/reverse-geocode` - Convert coordinates to address
- `POST /api/location/update-location` - Update agent location
- `POST /api/location/route` - Calculate route between points
- `GET /api/location/nearby-agents` - Find nearby agents
- `POST /api/location/distance` - Calculate distance

### Real-time Features (Socket.IO)
- `location_update` - Real-time location updates
- `order_status_changed` - Order status notifications
- `new_message` - Chat messages
- `agent_availability_changed` - Agent availability updates

### Payments (Campay Integration)
- `POST /api/payments/initiate` - Initiate payment
- `GET /api/payments/:id/status` - Check payment status
- `POST /api/payments/webhook` - Payment webhook

### Chat & Communication
- `GET /api/chats` - Get user chats
- `POST /api/chats` - Create new chat
- `GET /api/chats/:id/messages` - Get chat messages
- `POST /api/chats/:id/messages` - Send message

### Notifications
- `GET /api/notifications` - Get user notifications
- `PUT /api/notifications/:id/read` - Mark as read
- `DELETE /api/notifications/:id` - Delete notification

## 🔐 Authentication

All protected endpoints require JWT token in Authorization header:
```javascript
headers: {
  'Authorization': 'Bearer YOUR_JWT_TOKEN',
  'Content-Type': 'application/json'
}
```

### User Types & Permissions
- `CUSTOMER` - Access customer endpoints
- `SUPPLIER` - Access supplier endpoints  
- `DELIVERY_AGENT` - Access agent endpoints
- `ADMIN` - Access all endpoints

## 🗺️ Maps Integration (React Leaflet)

Your backend now supports React Leaflet with OpenStreetMap:
- No API keys required
- Free geocoding via Nominatim
- Real-time location tracking
- Route calculation
- Distance calculations

### Frontend Map Components Available:
- `LeafletMap.js` - Base map component
- `OrderTrackingMap.js` - Customer order tracking
- `LocationPickerMap.js` - Address selection
- `DeliveryNavigationMap.js` - Agent navigation

## 🔄 Real-time Features

Socket.IO events for real-time updates:

### Customer App Events:
```javascript
// Order tracking
socket.on('order_status_changed', (data) => {
  // Update order status in UI
});

socket.on('agent_location_update', (data) => {
  // Update agent location on map
});
```

### Delivery Agent App Events:
```javascript
// New job notifications
socket.on('new_job_available', (data) => {
  // Show new delivery job
});

// Location updates
socket.emit('location_update', {
  latitude: lat,
  longitude: lng
});
```

### Supplier Web App Events:
```javascript
// New orders
socket.on('new_order', (data) => {
  // Show new order notification
});
```

## 📊 Database Schema

Complete database schema with all user types:
- Users (base table)
- Customers (extends Users)
- Suppliers (extends Users)  
- DeliveryAgents (extends Users)
- Admins (extends Users)
- Products, Orders, OrderItems
- Payments, Chats, Messages
- Notifications, Ratings

## 🚀 Frontend Integration Examples

### Customer App (React Native)
```javascript
// API client setup
const API_BASE_URL = 'http://localhost:5000/api';

// Login
const login = async (email, password) => {
  const response = await fetch(`${API_BASE_URL}/customer/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  return response.json();
};

// Get products
const getProducts = async (token) => {
  const response = await fetch(`${API_BASE_URL}/products`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  return response.json();
};
```

### Supplier Web App (React.js)
```javascript
// Dashboard data
const getDashboard = async (token) => {
  const response = await fetch(`${API_BASE_URL}/supplier/dashboard`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  return response.json();
};

// Add product
const addProduct = async (token, productData) => {
  const response = await fetch(`${API_BASE_URL}/supplier/products`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(productData)
  });
  return response.json();
};
```

### Delivery Agent App (React Native)
```javascript
// Get available jobs
const getAvailableJobs = async (token) => {
  const response = await fetch(`${API_BASE_URL}/agent/jobs/available`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  return response.json();
};

// Accept job
const acceptJob = async (token, orderId) => {
  const response = await fetch(`${API_BASE_URL}/agent/jobs/${orderId}/accept`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}` }
  });
  return response.json();
};
```

## 🔧 Troubleshooting

### Common Issues:

1. **CORS Errors**: Update `ALLOWED_ORIGINS` in `.env`
2. **Database Connection**: Check `DATABASE_URL` format
3. **JWT Errors**: Verify `JWT_SECRET` is set
4. **Socket Connection**: Check `SOCKET_CORS_ORIGINS`

### Health Check:
```bash
curl http://localhost:5000/health
```

## 📝 Next Steps

1. Update your frontend apps to use these API endpoints
2. Configure environment variables for each frontend app
3. Test authentication flow across all apps
4. Implement real-time features with Socket.IO
5. Test map functionality with React Leaflet components

Your backend is now production-ready and supports all your frontend applications! 🎉
