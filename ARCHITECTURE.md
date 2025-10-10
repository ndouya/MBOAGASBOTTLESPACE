# System Architecture

## Overview

The Gas Bottle Delivery API follows a **layered architecture** pattern with clear separation of concerns.

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                         CLIENT LAYER                         │
│  (Mobile App, Web App, Postman, cURL, etc.)                 │
└─────────────────────────────────────────────────────────────┘
                              │
                              │ HTTP/HTTPS
                              │ JSON
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                      API GATEWAY LAYER                       │
│                                                               │
│  ┌─────────────────────────────────────────────────────┐   │
│  │              Express.js Application                  │   │
│  │  - CORS Middleware                                   │   │
│  │  - Body Parser                                       │   │
│  │  - Morgan Logger                                     │   │
│  │  - Error Handler                                     │   │
│  └─────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                     MIDDLEWARE LAYER                         │
│                                                               │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │ Authentication│  │ Authorization│  │  Validation  │     │
│  │   (JWT)      │  │  (Role-Based)│  │ (Validator)  │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                       ROUTING LAYER                          │
│                                                               │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐      │
│  │   Auth   │ │ Customer │ │ Supplier │ │  Agent   │      │
│  │  Routes  │ │  Routes  │ │  Routes  │ │  Routes  │      │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘      │
│                    ┌──────────┐                              │
│                    │  Admin   │                              │
│                    │  Routes  │                              │
│                    └──────────┘                              │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    CONTROLLER LAYER                          │
│                  (Business Logic)                            │
│                                                               │
│  ┌──────────────────┐  ┌──────────────────┐                │
│  │ authController   │  │ customerController│                │
│  │ - register()     │  │ - getProducts()   │                │
│  │ - login()        │  │ - createOrder()   │                │
│  │ - getProfile()   │  │ - getOrders()     │                │
│  └──────────────────┘  └──────────────────┘                │
│                                                               │
│  ┌──────────────────┐  ┌──────────────────┐                │
│  │supplierController│  │  agentController  │                │
│  │ - getInventory() │  │ - getDeliveries() │                │
│  │ - acceptOrder()  │  │ - startDelivery() │                │
│  └──────────────────┘  └──────────────────┘                │
│                                                               │
│  ┌──────────────────┐                                        │
│  │ adminController  │                                        │
│  │ - getUsers()     │                                        │
│  │ - getDashboard() │                                        │
│  └──────────────────┘                                        │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                      DATA ACCESS LAYER                       │
│                     (Prisma ORM)                             │
│                                                               │
│  ┌─────────────────────────────────────────────────────┐   │
│  │              Prisma Client                           │   │
│  │  - Type-safe queries                                 │   │
│  │  - Relationship handling                             │   │
│  │  - Transaction support                               │   │
│  │  - Migration management                              │   │
│  └─────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                      DATABASE LAYER                          │
│                         MySQL                                │
│                                                               │
│  ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐            │
│  │Users │ │Orders│ │Items │ │Deliv.│ │Addr. │            │
│  └──────┘ └──────┘ └──────┘ └──────┘ └──────┘            │
│  ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐                      │
│  │Prod. │ │Invent│ │Paymnt│ │Notif.│                      │
│  └──────┘ └──────┘ └──────┘ └──────┘                      │
└─────────────────────────────────────────────────────────────┘
```

## Component Breakdown

### 1. Client Layer
**Purpose**: Interface for end users and systems

**Components**:
- Mobile applications
- Web applications
- Third-party integrations
- Testing tools (Postman, cURL)

**Communication**: RESTful HTTP/HTTPS with JSON payloads

---

### 2. API Gateway Layer
**Purpose**: Entry point for all requests

**Components**:
- **Express.js Server** (`src/server.js`, `src/app.js`)
  - Request routing
  - Response formatting
  - Error handling

**Middleware**:
- `cors()` - Cross-origin resource sharing
- `express.json()` - JSON body parsing
- `morgan()` - HTTP request logging
- Global error handler

---

### 3. Middleware Layer
**Purpose**: Request processing and validation

**Components**:

#### Authentication (`src/middleware/auth.js`)
```javascript
authenticate()
- Validates JWT token
- Extracts user information
- Attaches user to request
```

#### Authorization (`src/middleware/auth.js`)
```javascript
authorize(...roles)
- Checks user role
- Grants/denies access
- Returns 403 if unauthorized
```

#### Validation (`src/middleware/validator.js`)
```javascript
validate()
- Validates request data
- Checks required fields
- Returns 400 with errors
```

---

### 4. Routing Layer
**Purpose**: Route HTTP requests to appropriate controllers

**Routes**:

| Route File | Base Path | Purpose |
|------------|-----------|---------|
| `authRoutes.js` | `/api/auth` | Authentication |
| `customerRoutes.js` | `/api/customer` | Customer operations |
| `supplierRoutes.js` | `/api/supplier` | Supplier operations |
| `deliveryAgentRoutes.js` | `/api/agent` | Agent operations |
| `adminRoutes.js` | `/api/admin` | Admin operations |

---

### 5. Controller Layer
**Purpose**: Business logic and orchestration

**Controllers**:

#### Auth Controller (`src/controllers/authController.js`)
- User registration
- Login/logout
- Profile management
- Password changes

#### Customer Controller (`src/controllers/customerController.js`)
- Product browsing
- Order creation
- Order tracking
- Address management
- Notifications

#### Supplier Controller (`src/controllers/supplierController.js`)
- Inventory management
- Order acceptance
- Agent assignment
- Dashboard statistics

#### Delivery Agent Controller (`src/controllers/deliveryAgentController.js`)
- Delivery viewing
- Status updates
- Location tracking
- Delivery completion

#### Admin Controller (`src/controllers/adminController.js`)
- User management
- Product management
- System analytics
- Order oversight

---

### 6. Data Access Layer
**Purpose**: Database abstraction and queries

**Components**:

#### Prisma Client (`src/config/database.js`)
- Type-safe database queries
- Automatic relationship handling
- Transaction support
- Connection pooling

**Key Features**:
```javascript
// Type-safe queries
const user = await prisma.user.findUnique({ where: { id } });

// Relationship loading
const order = await prisma.order.findUnique({
  include: { customer: true, orderItems: true }
});

// Transactions
await prisma.$transaction(async (tx) => {
  await tx.order.update({ ... });
  await tx.inventory.update({ ... });
});
```

---

### 7. Database Layer
**Purpose**: Data persistence

**Technology**: MySQL 5.7+

**Schema**:
- **9 main tables**
- **Indexed fields** for performance
- **Foreign key constraints**
- **Cascade deletes** where appropriate

---

## Data Flow Examples

### Example 1: Customer Places Order

```
1. Client → POST /api/customer/orders
   ↓
2. Express receives request
   ↓
3. authenticate() middleware validates JWT
   ↓
4. authorize('CUSTOMER') checks role
   ↓
5. Validation middleware checks request body
   ↓
6. customerController.createOrder() executes
   ↓
7. Prisma validates products and availability
   ↓
8. Transaction: Create order + order items + delivery
   ↓
9. Create notification for customer
   ↓
10. Return order with 201 status
```

### Example 2: Supplier Accepts Order

```
1. Client → POST /api/supplier/orders/:id/accept
   ↓
2. authenticate() validates JWT
   ↓
3. authorize('SUPPLIER') checks role
   ↓
4. supplierController.acceptOrder() executes
   ↓
5. Check inventory availability
   ↓
6. Transaction:
   - Update order status → CONFIRMED
   - Reduce inventory quantities
   - Update supplier assignment
   ↓
7. Create notification for customer
   ↓
8. Return updated order
```

### Example 3: Agent Completes Delivery

```
1. Client → POST /api/agent/deliveries/:id/complete
   ↓
2. authenticate() validates JWT
   ↓
3. authorize('DELIVERY_AGENT') checks role
   ↓
4. Validation checks request body
   ↓
5. agentController.completeDelivery() executes
   ↓
6. Transaction:
   - Update delivery (deliveredAt timestamp)
   - Update order status → DELIVERED
   - Update payment status (if cash)
   - Create payment record
   ↓
7. Create notification for customer
   ↓
8. Return completed delivery
```

---

## Security Architecture

### Authentication Flow

```
1. User submits credentials
   ↓
2. Server validates credentials
   ↓
3. Password verified with bcrypt
   ↓
4. JWT token generated with user info
   ↓
5. Token returned to client
   ↓
6. Client stores token
   ↓
7. Client includes token in Authorization header
   ↓
8. Server validates token on each request
```

### Authorization Flow

```
1. Request received with JWT token
   ↓
2. Token decoded and verified
   ↓
3. User role extracted
   ↓
4. Role checked against route requirements
   ↓
5. Access granted or denied (403)
```

---

## Database Schema Architecture

### Core Entities

```
User (Central entity)
├── role: CUSTOMER | SUPPLIER | DELIVERY_AGENT | ADMIN
├── customerOrders (as customer)
├── supplierOrders (as supplier)
├── deliveries (as agent)
├── addresses
├── supplierInventory
└── notifications

Order (Transaction entity)
├── customer → User
├── supplier → User
├── orderItems → OrderItem[]
├── delivery → Delivery
├── deliveryAddress → Address
└── payments → Payment[]

Product (Catalog entity)
├── orderItems → OrderItem[]
└── inventory → Inventory[]
```

### Relationships

- **One-to-Many**: User → Orders, User → Addresses
- **Many-to-One**: Order → User (customer/supplier)
- **One-to-One**: Order → Delivery
- **Many-to-Many**: Products ↔ Orders (via OrderItem)

---

## Scalability Considerations

### Horizontal Scaling
- Stateless API design
- JWT tokens (no session storage)
- Database connection pooling
- Load balancer ready

### Vertical Scaling
- Efficient Prisma queries
- Database indexes on frequently queried fields
- Pagination support
- Selective field loading

### Caching Strategy (Future)
- Product catalog caching
- User session caching
- Dashboard statistics caching
- Redis integration ready

---

## Error Handling Architecture

### Error Flow

```
Controller Error
    ↓
try-catch block
    ↓
Log error (console.error)
    ↓
Format error response
    ↓
Return appropriate HTTP status
    ↓
Global error handler (fallback)
```

### Error Types

- **400** - Validation errors
- **401** - Authentication errors
- **403** - Authorization errors
- **404** - Resource not found
- **500** - Server errors

---

## Monitoring & Logging

### Request Logging
- Morgan middleware logs all HTTP requests
- Format: `:method :url :status :response-time ms`

### Error Logging
- Console.error for all caught errors
- Includes error message and stack trace
- Production: Should integrate with error tracking service

### Performance Monitoring
- Response time tracking
- Database query performance
- API endpoint usage statistics

---

## Deployment Architecture

### Development
```
Local Machine
├── Node.js server (port 3000)
├── MySQL database (port 3306)
└── Prisma Studio (port 5555)
```

### Production
```
Cloud Platform (Railway/Heroku/AWS)
├── Application Server
│   ├── Load Balancer
│   ├── Multiple Node.js instances
│   └── Auto-scaling
├── Database Server
│   ├── Managed MySQL
│   ├── Automated backups
│   └── Connection pooling
└── Monitoring
    ├── Error tracking
    ├── Performance metrics
    └── Uptime monitoring
```

---

## Technology Stack Rationale

| Technology | Reason |
|------------|--------|
| **Node.js** | Non-blocking I/O, JavaScript ecosystem |
| **Express.js** | Minimal, flexible, widely adopted |
| **MySQL** | ACID compliance, relational data |
| **Prisma** | Type safety, migrations, developer experience |
| **JWT** | Stateless, scalable authentication |
| **bcrypt** | Industry standard password hashing |

---

## Future Architecture Enhancements

1. **Microservices** - Split into order, delivery, user services
2. **Message Queue** - RabbitMQ/Redis for async tasks
3. **Caching Layer** - Redis for performance
4. **WebSockets** - Real-time tracking
5. **API Gateway** - Kong/AWS API Gateway
6. **Service Mesh** - Istio for microservices
7. **Container Orchestration** - Kubernetes
8. **CDN** - CloudFlare for static assets

---

**This architecture provides a solid foundation for a production-ready gas bottle delivery system! 🚀**
