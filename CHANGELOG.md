# Changelog

All notable changes to the Gas Bottle Delivery API will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2024-01-15

### Added

#### Core Features
- **Authentication System**
  - User registration (customers)
  - Login with JWT tokens
  - Profile management
  - Password change functionality
  - Role-based access control (RBAC)

#### Customer Features
- Browse gas bottle products (full bottles and exchanges)
- Create orders with multiple items
- Track order status in real-time
- Manage multiple delivery addresses
- View order history with filters
- Receive in-app notifications
- Cancel orders (before supplier acceptance)

#### Supplier Features
- Dashboard with key statistics
- Inventory management for all products
- View and accept pending orders
- Assign delivery agents to orders
- Track order fulfillment
- Low stock alerts
- View available delivery agents

#### Delivery Agent Features
- Dashboard with delivery statistics
- View assigned deliveries
- Start delivery (pickup confirmation)
- Update real-time location
- Complete delivery with payment confirmation
- View delivery history
- Filter deliveries by status

#### Admin Features
- Comprehensive dashboard with system-wide statistics
- User management (CRUD operations)
- Product management (CRUD operations)
- View all orders across the system
- Update order status manually
- Analytics and reporting
- Filter users by role and status

#### Database Schema
- User model with role-based types
- Product model with pricing in FCFA
- Order model with status tracking
- OrderItem model for order details
- Delivery model with tracking info
- Address model for delivery locations
- Payment model for transaction records
- Notification model for user alerts
- Inventory model for stock management

#### Products & Pricing (Cameroon Market)
- Full Gas Bottles:
  - 6kg: 13,500 FCFA
  - 13kg: 24,500 FCFA
  - 35kg: 63,500 FCFA
- Empty Bottle Exchange:
  - 6kg: 3,500 FCFA
  - 12kg: 6,500 FCFA
  - 15kg: 7,800 FCFA
  - 38kg: 19,700 FCFA

#### API Endpoints
- 40+ RESTful API endpoints
- Organized by user role
- Comprehensive error handling
- Input validation with express-validator
- Pagination support for list endpoints

#### Security Features
- Password hashing with bcryptjs (10 rounds)
- JWT-based authentication
- Token expiration (7 days default)
- Role-based authorization middleware
- SQL injection prevention (Prisma ORM)
- CORS enabled
- Input sanitization

#### Documentation
- Comprehensive README.md
- API Testing Guide with examples
- Quick Start Guide (5-minute setup)
- Deployment Guide (multiple platforms)
- Postman Collection (JSON)
- Changelog
- Environment variable examples

#### Development Tools
- Prisma ORM for database management
- Database migrations
- Seed script with sample data
- Prisma Studio integration
- Hot reload with nodemon
- Morgan for request logging

#### Database Seeding
- Default admin account
- Sample supplier account
- Sample delivery agent
- Sample customer account
- All products pre-configured
- Sample inventory data
- Sample delivery address

### Technical Stack
- **Runtime**: Node.js
- **Framework**: Express.js 4.18.2
- **Database**: MySQL 5.7+
- **ORM**: Prisma 5.7.0
- **Authentication**: JWT (jsonwebtoken 9.0.2)
- **Password Hashing**: bcryptjs 2.4.3
- **Validation**: express-validator 7.0.1
- **Logging**: morgan 1.10.0
- **CORS**: cors 2.8.5

### Database Indexes
- User email (unique)
- Order customer ID
- Order supplier ID
- Order status
- Delivery agent ID
- Address user ID
- Payment order ID
- Notification user ID
- Inventory supplier-product composite unique

### Order Status Flow
```
PENDING → CONFIRMED → ASSIGNED → IN_TRANSIT → DELIVERED
                                              ↓
                                          CANCELLED
```

### Payment Methods
- CASH (Cash on delivery)
- MOBILE_MONEY (MTN, Orange Money)
- BANK_TRANSFER

### Payment Status
- PENDING
- COMPLETED
- FAILED
- REFUNDED

### User Roles
- CUSTOMER
- SUPPLIER
- DELIVERY_AGENT
- ADMIN

### Notifications
- Order created
- Order confirmed by supplier
- Delivery agent assigned
- Delivery in transit
- Delivery completed
- Order cancelled
- Order status updated

### API Response Formats
- Consistent JSON responses
- Proper HTTP status codes
- Error messages with details
- Success messages with data
- Validation error arrays

### Environment Configuration
- Database URL configuration
- JWT secret configuration
- Port configuration
- Environment mode (dev/production)
- Admin default credentials

### Scripts
- `npm start` - Start production server
- `npm run dev` - Start development server with hot reload
- `npm run prisma:generate` - Generate Prisma Client
- `npm run prisma:migrate` - Run database migrations
- `npm run prisma:studio` - Open Prisma Studio GUI
- `npm run seed` - Seed database with initial data

### Default Credentials
- Admin: admin@gasdelivery.cm / Admin@123
- Supplier: supplier@gasdelivery.cm / Supplier@123
- Agent: agent@gasdelivery.cm / Agent@123
- Customer: customer@gasdelivery.cm / Customer@123

### Deployment Support
- Railway deployment guide
- Heroku deployment guide
- DigitalOcean deployment guide
- AWS EC2 deployment guide
- Docker deployment configuration
- Environment variable templates
- Database hosting options

### Performance Features
- Database connection pooling
- Efficient queries with Prisma
- Indexed database fields
- Optimized relationships
- Transaction support for critical operations

### Error Handling
- Global error handler
- Route-specific error handling
- Validation error formatting
- Database error handling
- Authentication error handling
- Authorization error handling

### Logging
- Request logging with Morgan
- Development mode detailed logs
- Production mode error logs
- Timestamp formatting
- HTTP method and status logging

### CORS Configuration
- Enabled for all origins (development)
- Configurable for production
- Credentials support
- Pre-flight request handling

### Graceful Shutdown
- SIGTERM signal handling
- SIGINT signal handling
- Database connection cleanup
- HTTP server graceful close

### Code Organization
- MVC-inspired architecture
- Separate controllers for each role
- Modular route definitions
- Reusable middleware
- Utility helper functions
- Centralized database configuration

### Validation Rules
- Email format validation
- Password strength requirements (min 6 chars)
- Phone number validation
- Required field validation
- Numeric validation for quantities and prices
- Enum validation for status and roles

### Database Relationships
- One-to-many: User → Orders
- One-to-many: User → Addresses
- One-to-many: Order → OrderItems
- One-to-one: Order → Delivery
- Many-to-one: Order → User (customer)
- Many-to-one: Order → User (supplier)
- Many-to-one: Delivery → User (agent)
- One-to-many: User → Notifications

### Cameroon-Specific Features
- Pricing in FCFA (Central African CFA franc)
- Support for local payment methods
- Cameroon regions support
- French-friendly naming conventions
- Local phone number format support

## [Unreleased]

### Planned Features
- SMS notifications integration
- Email notifications
- Real-time tracking with WebSockets
- Mobile Money API integration (MTN, Orange)
- Advanced analytics dashboard
- Multi-language support (French/English)
- Customer ratings and reviews
- Delivery scheduling
- Recurring orders
- Promotional codes and discounts
- Invoice generation (PDF)
- Export reports (CSV/Excel)
- Push notifications (mobile app)
- Image upload for products
- Profile picture upload
- Order cancellation reasons
- Delivery proof of delivery (signature/photo)
- Chat system between customer and agent
- Route optimization for agents
- Geolocation tracking
- Payment gateway integration
- Refund management
- Customer loyalty program
- Supplier performance metrics
- Agent performance metrics
- Advanced search and filters
- Bulk operations for admin
- Audit logs
- Two-factor authentication (2FA)
- Password reset via email
- Account verification
- Terms and conditions acceptance
- Privacy policy
- GDPR compliance features

### Known Issues
None reported yet.

### Security Considerations
- Change default JWT_SECRET in production
- Update default user passwords
- Enable HTTPS in production
- Configure CORS for specific origins
- Implement rate limiting
- Add request size limits
- Enable helmet.js security headers
- Set up monitoring and alerts
- Regular security audits
- Keep dependencies updated

---

## Version History

- **1.0.0** (2024-01-15) - Initial release with core features

---

For more information, see [README.md](README.md)
