# API Testing Guide

This guide provides step-by-step instructions for testing the Gas Bottle Delivery API.

## Setup

1. Ensure the server is running: `npm run dev`
2. Server should be accessible at: `http://localhost:3000`

## Testing Flow

### 1. Customer Registration and Order Flow

#### Step 1: Register a New Customer
```http
POST http://localhost:3000/api/auth/register
Content-Type: application/json

{
  "email": "testcustomer@example.com",
  "password": "Test@123",
  "firstName": "Test",
  "lastName": "Customer",
  "phone": "+237655555555"
}
```

**Expected Response:**
```json
{
  "message": "Registration successful",
  "user": {
    "id": "...",
    "email": "testcustomer@example.com",
    "firstName": "Test",
    "lastName": "Customer",
    "phone": "+237655555555",
    "role": "CUSTOMER"
  },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Save the token for subsequent requests!**

#### Step 2: Create a Delivery Address
```http
POST http://localhost:3000/api/customer/addresses
Authorization: Bearer YOUR_TOKEN_HERE
Content-Type: application/json

{
  "label": "Home",
  "street": "Avenue de la Liberté, Quartier Bastos",
  "city": "Yaoundé",
  "region": "Centre",
  "postalCode": "1234",
  "landmark": "Near Total Station",
  "phone": "+237655555555",
  "isDefault": true
}
```

**Expected Response:**
```json
{
  "message": "Address created successfully",
  "address": {
    "id": "address-id-here",
    "label": "Home",
    "street": "Avenue de la Liberté, Quartier Bastos",
    "city": "Yaoundé",
    "region": "Centre",
    "isDefault": true
  }
}
```

**Save the address ID!**

#### Step 3: Browse Available Products
```http
GET http://localhost:3000/api/customer/products
Authorization: Bearer YOUR_TOKEN_HERE
```

**Expected Response:**
```json
{
  "products": [
    {
      "id": "full-6kg",
      "name": "Full Gas Bottle 6kg",
      "type": "FULL_BOTTLE",
      "size": "6kg",
      "price": 13500,
      "description": "Full 6kg gas bottle with gas inside",
      "isActive": true
    },
    ...
  ]
}
```

#### Step 4: Create an Order
```http
POST http://localhost:3000/api/customer/orders
Authorization: Bearer YOUR_TOKEN_HERE
Content-Type: application/json

{
  "items": [
    {
      "productId": "full-6kg",
      "quantity": 2
    },
    {
      "productId": "exchange-12kg",
      "quantity": 1
    }
  ],
  "deliveryAddressId": "YOUR_ADDRESS_ID_HERE",
  "paymentMethod": "CASH",
  "notes": "Please call 30 minutes before delivery"
}
```

**Expected Response:**
```json
{
  "message": "Order created successfully",
  "order": {
    "id": "order-id",
    "orderNumber": "ORD-ABC123-XYZ",
    "status": "PENDING",
    "totalAmount": 33500,
    "orderItems": [...],
    "deliveryAddress": {...}
  }
}
```

#### Step 5: Track Order
```http
GET http://localhost:3000/api/customer/orders/ORDER_ID_HERE
Authorization: Bearer YOUR_TOKEN_HERE
```

---

### 2. Supplier Flow

#### Step 1: Login as Supplier
```http
POST http://localhost:3000/api/auth/login
Content-Type: application/json

{
  "email": "supplier@gasdelivery.cm",
  "password": "Supplier@123"
}
```

**Save the supplier token!**

#### Step 2: View Dashboard
```http
GET http://localhost:3000/api/supplier/dashboard
Authorization: Bearer SUPPLIER_TOKEN_HERE
```

#### Step 3: Check Inventory
```http
GET http://localhost:3000/api/supplier/inventory
Authorization: Bearer SUPPLIER_TOKEN_HERE
```

#### Step 4: View Pending Orders
```http
GET http://localhost:3000/api/supplier/orders?status=PENDING
Authorization: Bearer SUPPLIER_TOKEN_HERE
```

#### Step 5: Accept an Order
```http
POST http://localhost:3000/api/supplier/orders/ORDER_ID_HERE/accept
Authorization: Bearer SUPPLIER_TOKEN_HERE
```

**Expected Response:**
```json
{
  "message": "Order accepted successfully",
  "order": {
    "id": "...",
    "status": "CONFIRMED",
    "supplierId": "supplier-id"
  }
}
```

#### Step 6: Get Available Delivery Agents
```http
GET http://localhost:3000/api/supplier/delivery-agents
Authorization: Bearer SUPPLIER_TOKEN_HERE
```

#### Step 7: Assign Delivery Agent
```http
POST http://localhost:3000/api/supplier/orders/ORDER_ID_HERE/assign-agent
Authorization: Bearer SUPPLIER_TOKEN_HERE
Content-Type: application/json

{
  "agentId": "AGENT_ID_HERE"
}
```

#### Step 8: Update Inventory
```http
PUT http://localhost:3000/api/supplier/inventory
Authorization: Bearer SUPPLIER_TOKEN_HERE
Content-Type: application/json

{
  "productId": "full-6kg",
  "quantity": 100
}
```

---

### 3. Delivery Agent Flow

#### Step 1: Login as Delivery Agent
```http
POST http://localhost:3000/api/auth/login
Content-Type: application/json

{
  "email": "agent@gasdelivery.cm",
  "password": "Agent@123"
}
```

**Save the agent token!**

#### Step 2: View Dashboard
```http
GET http://localhost:3000/api/agent/dashboard
Authorization: Bearer AGENT_TOKEN_HERE
```

#### Step 3: View Assigned Deliveries
```http
GET http://localhost:3000/api/agent/deliveries
Authorization: Bearer AGENT_TOKEN_HERE
```

#### Step 4: Start Delivery (Pickup)
```http
POST http://localhost:3000/api/agent/deliveries/DELIVERY_ID_HERE/start
Authorization: Bearer AGENT_TOKEN_HERE
```

**Expected Response:**
```json
{
  "message": "Delivery started successfully",
  "delivery": {
    "id": "...",
    "pickedUpAt": "2024-01-15T10:30:00.000Z",
    "order": {
      "status": "IN_TRANSIT"
    }
  }
}
```

#### Step 5: Update Location (Optional)
```http
PUT http://localhost:3000/api/agent/deliveries/DELIVERY_ID_HERE/location
Authorization: Bearer AGENT_TOKEN_HERE
Content-Type: application/json

{
  "location": "3.8480° N, 11.5021° E - Near Rond-point Deido"
}
```

#### Step 6: Complete Delivery
```http
POST http://localhost:3000/api/agent/deliveries/DELIVERY_ID_HERE/complete
Authorization: Bearer AGENT_TOKEN_HERE
Content-Type: application/json

{
  "notes": "Delivered successfully to customer",
  "paymentReceived": true
}
```

**Expected Response:**
```json
{
  "message": "Delivery completed successfully",
  "delivery": {
    "id": "...",
    "deliveredAt": "2024-01-15T11:00:00.000Z",
    "order": {
      "status": "DELIVERED",
      "paymentStatus": "COMPLETED"
    }
  }
}
```

---

### 4. Admin Flow

#### Step 1: Login as Admin
```http
POST http://localhost:3000/api/auth/login
Content-Type: application/json

{
  "email": "admin@gasdelivery.cm",
  "password": "Admin@123"
}
```

**Save the admin token!**

#### Step 2: View Dashboard
```http
GET http://localhost:3000/api/admin/dashboard
Authorization: Bearer ADMIN_TOKEN_HERE
```

**Expected Response:**
```json
{
  "statistics": {
    "users": {
      "total": 10,
      "customers": 5,
      "suppliers": 2,
      "agents": 2
    },
    "orders": {
      "total": 50,
      "pending": 5,
      "completed": 40,
      "today": 3
    },
    "revenue": {
      "total": 1500000
    }
  },
  "recentOrders": [...]
}
```

#### Step 3: View All Users
```http
GET http://localhost:3000/api/admin/users
Authorization: Bearer ADMIN_TOKEN_HERE
```

#### Step 4: Create a New Supplier
```http
POST http://localhost:3000/api/admin/users
Authorization: Bearer ADMIN_TOKEN_HERE
Content-Type: application/json

{
  "email": "newsupplier@example.com",
  "password": "Supplier@123",
  "firstName": "New",
  "lastName": "Supplier",
  "phone": "+237666666666",
  "role": "SUPPLIER"
}
```

#### Step 5: View Analytics
```http
GET http://localhost:3000/api/admin/analytics
Authorization: Bearer ADMIN_TOKEN_HERE
```

#### Step 6: View All Orders
```http
GET http://localhost:3000/api/admin/orders
Authorization: Bearer ADMIN_TOKEN_HERE
```

#### Step 7: Update Order Status (if needed)
```http
PUT http://localhost:3000/api/admin/orders/ORDER_ID_HERE/status
Authorization: Bearer ADMIN_TOKEN_HERE
Content-Type: application/json

{
  "status": "CANCELLED"
}
```

#### Step 8: Manage Products
```http
# Get all products
GET http://localhost:3000/api/admin/products
Authorization: Bearer ADMIN_TOKEN_HERE

# Create new product
POST http://localhost:3000/api/admin/products
Authorization: Bearer ADMIN_TOKEN_HERE
Content-Type: application/json

{
  "name": "Full Gas Bottle 50kg",
  "type": "FULL_BOTTLE",
  "size": "50kg",
  "price": 85000,
  "description": "Full 50kg gas bottle for commercial use"
}

# Update product
PUT http://localhost:3000/api/admin/products/PRODUCT_ID_HERE
Authorization: Bearer ADMIN_TOKEN_HERE
Content-Type: application/json

{
  "price": 90000,
  "isActive": true
}
```

---

## Common Test Scenarios

### Scenario 1: Complete Order Lifecycle
1. Customer registers and logs in
2. Customer creates delivery address
3. Customer browses products
4. Customer places order
5. Supplier accepts order
6. Supplier assigns delivery agent
7. Agent starts delivery
8. Agent completes delivery
9. Customer receives notification

### Scenario 2: Order Cancellation
1. Customer places order
2. Customer cancels order (before supplier accepts)
3. Order status changes to CANCELLED

### Scenario 3: Inventory Management
1. Supplier checks inventory
2. Supplier updates inventory quantities
3. Supplier accepts orders (inventory decreases)
4. Supplier checks low stock items

### Scenario 4: Multiple Addresses
1. Customer creates multiple addresses
2. Customer sets one as default
3. Customer places orders to different addresses
4. Customer updates/deletes addresses

---

## Error Testing

### Test Invalid Token
```http
GET http://localhost:3000/api/customer/products
Authorization: Bearer invalid_token
```

**Expected Response:** 401 Unauthorized

### Test Missing Required Fields
```http
POST http://localhost:3000/api/customer/orders
Authorization: Bearer YOUR_TOKEN_HERE
Content-Type: application/json

{
  "items": []
}
```

**Expected Response:** 400 Bad Request with validation errors

### Test Unauthorized Access
```http
# Try to access admin endpoint with customer token
GET http://localhost:3000/api/admin/dashboard
Authorization: Bearer CUSTOMER_TOKEN_HERE
```

**Expected Response:** 403 Forbidden

### Test Non-existent Resource
```http
GET http://localhost:3000/api/customer/orders/non-existent-id
Authorization: Bearer YOUR_TOKEN_HERE
```

**Expected Response:** 404 Not Found

---

## Tips for Testing

1. **Use Postman or Thunder Client**: Create collections for each user role
2. **Save Tokens**: Store tokens in environment variables
3. **Test in Order**: Follow the natural flow of the application
4. **Check Notifications**: After key actions, check notifications endpoint
5. **Verify Database**: Use Prisma Studio to verify data changes
6. **Test Edge Cases**: Try invalid data, missing fields, etc.
7. **Monitor Console**: Check server logs for errors

---

## Prisma Studio

To visually inspect the database:
```bash
npm run prisma:studio
```

This opens a web interface at `http://localhost:5555` where you can:
- View all tables and records
- Edit data directly
- Test relationships
- Debug issues

---

## Quick Test Script (PowerShell)

```powershell
# Set base URL
$baseUrl = "http://localhost:3000/api"

# Login as customer
$loginResponse = Invoke-RestMethod -Uri "$baseUrl/auth/login" -Method Post -Body (@{
    email = "customer@gasdelivery.cm"
    password = "Customer@123"
} | ConvertTo-Json) -ContentType "application/json"

$token = $loginResponse.token
Write-Host "Token: $token"

# Get products
$headers = @{
    Authorization = "Bearer $token"
}

$products = Invoke-RestMethod -Uri "$baseUrl/customer/products" -Method Get -Headers $headers
Write-Host "Products:" ($products | ConvertTo-Json -Depth 3)
```

---

## Troubleshooting

### Server won't start
- Check if MySQL is running
- Verify DATABASE_URL in .env
- Run `npm install` again

### Database errors
- Run `npm run prisma:generate`
- Run `npm run prisma:migrate`
- Check MySQL connection

### Authentication errors
- Verify JWT_SECRET is set in .env
- Check token expiration
- Ensure Authorization header format: `Bearer <token>`

### 404 errors
- Verify endpoint URL
- Check HTTP method (GET, POST, PUT, DELETE)
- Ensure server is running

---

**Happy Testing! 🚀**
