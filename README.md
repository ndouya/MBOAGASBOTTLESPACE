# Gas Bottle Delivery Application - Cameroon Market

A comprehensive Node.js backend application for managing gas bottle delivery services in Cameroon. The system supports four main actors: Customers, Suppliers, Delivery Agents, and Administrators.

## 🌟 Features

### Customer Features
- Browse available gas bottles (full bottles and exchange options)
- Place orders with delivery address
- Track order status in real-time
- Manage multiple delivery addresses
- View order history
- Receive notifications

### Supplier Features
- Manage inventory for different bottle sizes
- Accept pending orders
- Assign delivery agents to orders
- View dashboard with statistics
- Track low stock items
- Manage order fulfillment

### Delivery Agent Features
- View assigned deliveries
- Start delivery (pickup from supplier)
- Update real-time location
- Complete delivery and confirm payment
- View delivery history and statistics

### Admin Features
- Manage all users (customers, suppliers, agents)
- Manage products and pricing
- View all orders and update status
- Access comprehensive analytics
- Monitor system-wide statistics

## 📦 Products & Pricing

### Full Gas Bottles (with gas inside)
- 6kg: 13,500 FCFA
- 13kg: 24,500 FCFA
- 35kg: 63,500 FCFA

### Empty Bottle Exchange
- 6kg: 3,500 FCFA
- 12kg: 6,500 FCFA
- 15kg: 7,800 FCFA
- 38kg: 19,700 FCFA

## 🛠️ Technology Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MySQL
- **ORM**: Prisma
- **Authentication**: JWT (JSON Web Tokens)
- **Password Hashing**: bcryptjs
- **Validation**: express-validator

## 📋 Prerequisites

- Node.js (v14 or higher)
- MySQL (v5.7 or higher)
- npm or yarn

## 🚀 Installation & Setup

### 1. Clone the repository
```bash
cd windsurf-project
```

### 2. Install dependencies
```bash
npm install
```

### 3. Configure environment variables
Create a `.env` file in the root directory:
```bash
cp .env.example .env
```

Edit `.env` with your configuration:
```env
DATABASE_URL="mysql://username:password@localhost:3306/gas_delivery_db"
JWT_SECRET="your-super-secret-jwt-key-change-this-in-production"
JWT_EXPIRES_IN="7d"
PORT=3000
NODE_ENV="development"
```

### 4. Create MySQL database
```sql
CREATE DATABASE gas_delivery_db;
```

### 5. Run Prisma migrations
```bash
npm run prisma:generate
npm run prisma:migrate
```

### 6. Seed the database
```bash
npm run seed
```

This will create:
- Default admin user
- Sample supplier
- Sample delivery agent
- Sample customer
- All products with pricing
- Sample inventory

### 7. Start the server
```bash
# Development mode with auto-reload
npm run dev

# Production mode
npm start
```

The server will start on `http://localhost:3000`

## 🔐 Default Credentials

After seeding, you can login with these accounts:

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@gasdelivery.cm | Admin@123 |
| Supplier | supplier@gasdelivery.cm | Supplier@123 |
| Delivery Agent | agent@gasdelivery.cm | Agent@123 |
| Customer | customer@gasdelivery.cm | Customer@123 |

## 📚 API Documentation

### Base URL
```
http://localhost:3000/api
```

### Authentication
All protected routes require a JWT token in the Authorization header:
```
Authorization: Bearer <your_jwt_token>
```

---

## 🔑 Authentication Endpoints

### Register (Customer)
```http
POST /api/auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123",
  "firstName": "John",
  "lastName": "Doe",
  "phone": "+237600000000"
}
```

### Login
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}
```

### Get Profile
```http
GET /api/auth/profile
Authorization: Bearer <token>
```

### Update Profile
```http
PUT /api/auth/profile
Authorization: Bearer <token>
Content-Type: application/json

{
  "firstName": "John",
  "lastName": "Doe",
  "phone": "+237600000000"
}
```

### Change Password
```http
POST /api/auth/change-password
Authorization: Bearer <token>
Content-Type: application/json

{
  "currentPassword": "oldpassword",
  "newPassword": "newpassword"
}
```

---

## 👤 Customer Endpoints

### Get Products
```http
GET /api/customer/products
GET /api/customer/products?type=FULL_BOTTLE
GET /api/customer/products?size=6kg
Authorization: Bearer <token>
```

### Get Product by ID
```http
GET /api/customer/products/:id
Authorization: Bearer <token>
```

### Create Order
```http
POST /api/customer/orders
Authorization: Bearer <token>
Content-Type: application/json

{
  "items": [
    {
      "productId": "full-6kg",
      "quantity": 2
    }
  ],
  "deliveryAddressId": "address-id",
  "paymentMethod": "CASH",
  "notes": "Please call before delivery"
}
```

### Get Orders
```http
GET /api/customer/orders
GET /api/customer/orders?status=PENDING
Authorization: Bearer <token>
```

### Get Order by ID
```http
GET /api/customer/orders/:id
Authorization: Bearer <token>
```

### Cancel Order
```http
POST /api/customer/orders/:id/cancel
Authorization: Bearer <token>
```

### Get Addresses
```http
GET /api/customer/addresses
Authorization: Bearer <token>
```

### Create Address
```http
POST /api/customer/addresses
Authorization: Bearer <token>
Content-Type: application/json

{
  "label": "Home",
  "street": "Rue de la Réunification",
  "city": "Douala",
  "region": "Littoral",
  "postalCode": "2035",
  "landmark": "Near Akwa Palace",
  "phone": "+237600000000",
  "isDefault": true
}
```

### Update Address
```http
PUT /api/customer/addresses/:id
Authorization: Bearer <token>
Content-Type: application/json

{
  "label": "Office",
  "isDefault": false
}
```

### Delete Address
```http
DELETE /api/customer/addresses/:id
Authorization: Bearer <token>
```

### Get Notifications
```http
GET /api/customer/notifications
Authorization: Bearer <token>
```

### Mark Notification as Read
```http
POST /api/customer/notifications/:id/read
Authorization: Bearer <token>
```

---

## 🏪 Supplier Endpoints

### Get Dashboard
```http
GET /api/supplier/dashboard
Authorization: Bearer <token>
```

### Get Inventory
```http
GET /api/supplier/inventory
Authorization: Bearer <token>
```

### Update Inventory
```http
PUT /api/supplier/inventory
Authorization: Bearer <token>
Content-Type: application/json

{
  "productId": "full-6kg",
  "quantity": 50
}
```

### Get Orders
```http
GET /api/supplier/orders
GET /api/supplier/orders?status=PENDING
Authorization: Bearer <token>
```

### Get Order by ID
```http
GET /api/supplier/orders/:id
Authorization: Bearer <token>
```

### Accept Order
```http
POST /api/supplier/orders/:id/accept
Authorization: Bearer <token>
```

### Assign Delivery Agent
```http
POST /api/supplier/orders/:id/assign-agent
Authorization: Bearer <token>
Content-Type: application/json

{
  "agentId": "agent-user-id"
}
```

### Get Delivery Agents
```http
GET /api/supplier/delivery-agents
Authorization: Bearer <token>
```

---

## 🚚 Delivery Agent Endpoints

### Get Dashboard
```http
GET /api/agent/dashboard
Authorization: Bearer <token>
```

### Get Deliveries
```http
GET /api/agent/deliveries
GET /api/agent/deliveries?status=IN_TRANSIT
Authorization: Bearer <token>
```

### Get Delivery by ID
```http
GET /api/agent/deliveries/:id
Authorization: Bearer <token>
```

### Start Delivery (Pickup)
```http
POST /api/agent/deliveries/:id/start
Authorization: Bearer <token>
```

### Update Location
```http
PUT /api/agent/deliveries/:id/location
Authorization: Bearer <token>
Content-Type: application/json

{
  "location": "3.8480° N, 11.5021° E"
}
```

### Complete Delivery
```http
POST /api/agent/deliveries/:id/complete
Authorization: Bearer <token>
Content-Type: application/json

{
  "notes": "Delivered successfully",
  "paymentReceived": true
}
```

---

## 👨‍💼 Admin Endpoints

### Get Dashboard
```http
GET /api/admin/dashboard
Authorization: Bearer <token>
```

### Get Analytics
```http
GET /api/admin/analytics
GET /api/admin/analytics?startDate=2024-01-01&endDate=2024-12-31
Authorization: Bearer <token>
```

### User Management

#### Get All Users
```http
GET /api/admin/users
GET /api/admin/users?role=CUSTOMER
GET /api/admin/users?isActive=true
Authorization: Bearer <token>
```

#### Get User by ID
```http
GET /api/admin/users/:id
Authorization: Bearer <token>
```

#### Create User
```http
POST /api/admin/users
Authorization: Bearer <token>
Content-Type: application/json

{
  "email": "newuser@example.com",
  "password": "password123",
  "firstName": "Jane",
  "lastName": "Smith",
  "phone": "+237600000000",
  "role": "SUPPLIER"
}
```

#### Update User
```http
PUT /api/admin/users/:id
Authorization: Bearer <token>
Content-Type: application/json

{
  "firstName": "Jane",
  "isActive": false
}
```

#### Delete User
```http
DELETE /api/admin/users/:id
Authorization: Bearer <token>
```

### Product Management

#### Get All Products
```http
GET /api/admin/products
Authorization: Bearer <token>
```

#### Create Product
```http
POST /api/admin/products
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "Full Gas Bottle 50kg",
  "type": "FULL_BOTTLE",
  "size": "50kg",
  "price": 85000,
  "description": "Full 50kg gas bottle"
}
```

#### Update Product
```http
PUT /api/admin/products/:id
Authorization: Bearer <token>
Content-Type: application/json

{
  "price": 90000,
  "isActive": true
}
```

#### Delete Product
```http
DELETE /api/admin/products/:id
Authorization: Bearer <token>
```

### Order Management

#### Get All Orders
```http
GET /api/admin/orders
GET /api/admin/orders?status=PENDING
GET /api/admin/orders?customerId=user-id
Authorization: Bearer <token>
```

#### Update Order Status
```http
PUT /api/admin/orders/:id/status
Authorization: Bearer <token>
Content-Type: application/json

{
  "status": "DELIVERED"
}
```

---

## 📊 Order Status Flow

```
PENDING → CONFIRMED → ASSIGNED → IN_TRANSIT → DELIVERED
                                              ↓
                                          CANCELLED
```

- **PENDING**: Order created, waiting for supplier acceptance
- **CONFIRMED**: Supplier accepted and preparing order
- **ASSIGNED**: Delivery agent assigned
- **IN_TRANSIT**: Agent picked up and delivering
- **DELIVERED**: Successfully delivered
- **CANCELLED**: Order cancelled

## 💳 Payment Methods

- **CASH**: Cash on delivery
- **MOBILE_MONEY**: Mobile money (MTN, Orange Money)
- **BANK_TRANSFER**: Bank transfer

## 🗄️ Database Schema

The application uses the following main entities:

- **User**: Stores all user types (Customer, Supplier, Agent, Admin)
- **Product**: Gas bottle products with pricing
- **Inventory**: Supplier inventory management
- **Order**: Customer orders
- **OrderItem**: Individual items in an order
- **Delivery**: Delivery tracking information
- **Address**: Customer delivery addresses
- **Payment**: Payment records
- **Notification**: User notifications

## 🔧 Prisma Commands

```bash
# Generate Prisma Client
npm run prisma:generate

# Create and apply migrations
npm run prisma:migrate

# Open Prisma Studio (Database GUI)
npm run prisma:studio

# Seed database
npm run seed
```

## 🧪 Testing the API

You can test the API using:
- **Postman**: Import the endpoints and test
- **cURL**: Command-line testing
- **Thunder Client**: VS Code extension
- **Insomnia**: API client

### Example cURL Request
```bash
# Login
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"customer@gasdelivery.cm","password":"Customer@123"}'

# Get Products (replace TOKEN with actual token)
curl -X GET http://localhost:3000/api/customer/products \
  -H "Authorization: Bearer TOKEN"
```

## 📁 Project Structure

```
windsurf-project/
├── prisma/
│   ├── schema.prisma          # Database schema
│   └── seed.js                # Database seeding
├── src/
│   ├── config/
│   │   └── database.js        # Prisma client configuration
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── customerController.js
│   │   ├── supplierController.js
│   │   ├── deliveryAgentController.js
│   │   └── adminController.js
│   ├── middleware/
│   │   ├── auth.js            # Authentication & authorization
│   │   └── validator.js       # Request validation
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── customerRoutes.js
│   │   ├── supplierRoutes.js
│   │   ├── deliveryAgentRoutes.js
│   │   └── adminRoutes.js
│   ├── utils/
│   │   └── helpers.js         # Helper functions
│   ├── app.js                 # Express app configuration
│   └── server.js              # Server entry point
├── .env                       # Environment variables
├── .env.example               # Environment template
├── .gitignore
├── package.json
└── README.md
```

## 🔒 Security Features

- Password hashing with bcrypt
- JWT-based authentication
- Role-based access control (RBAC)
- Input validation and sanitization
- SQL injection prevention (Prisma ORM)
- CORS enabled

## 🌍 Cameroon-Specific Features

- Pricing in FCFA (Central African CFA franc)
- Support for local payment methods (Mobile Money)
- French-friendly naming conventions
- Cameroon regions and cities support

## 🚀 Deployment

### Environment Variables for Production
```env
NODE_ENV=production
DATABASE_URL="mysql://user:pass@host:3306/db"
JWT_SECRET="strong-random-secret-key"
PORT=3000
```

### Recommended Hosting
- **Backend**: Heroku, DigitalOcean, AWS, Railway
- **Database**: PlanetScale, AWS RDS, DigitalOcean Managed MySQL

## 📝 License

MIT License

## 👥 Support

For support and questions, please contact the development team.

---

**Built with ❤️ for the Cameroon market**
