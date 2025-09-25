# MboaGasBottleSpace Backend API

A comprehensive Node.js backend API for the MboaGasBottleSpace gas delivery platform, built with Express.js, Prisma ORM, and MySQL.

## 🚀 Features

- **Authentication & Authorization**: JWT-based auth with role-based access control
- **User Management**: Support for Customers, Suppliers, Delivery Agents, and Admins
- **Product Management**: CRUD operations for gas cylinders and accessories
- **Order Management**: Complete order lifecycle with status tracking
- **Payment Integration**: Campay mobile money and cash on delivery
- **Real-time Chat**: Socket.IO powered messaging system
- **Notifications**: Real-time notifications for all user types
- **Rating System**: Customer reviews and supplier ratings
- **File Upload**: Image and document upload with validation
- **Database**: MySQL with Prisma ORM for type-safe database operations

## 🛠️ Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MySQL
- **ORM**: Prisma
- **Authentication**: JWT
- **Real-time**: Socket.IO
- **File Upload**: Multer
- **Payment**: Campay API
- **Validation**: Joi
- **Security**: Helmet, CORS, bcryptjs

## 📋 Prerequisites

- Node.js (v16 or higher)
- MySQL (v8.0 or higher)
- npm or yarn

## 🔧 Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd gas-delivery-platform/backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   ```
   Update the `.env` file with your configuration:
   ```env
   DATABASE_URL="mysql://username:password@localhost:3306/database_name"
   JWT_SECRET="your-super-secret-jwt-key"
   CAMPAY_APP_USERNAME="your-campay-username"
   CAMPAY_APP_PASSWORD="your-campay-password"
   ```

4. **Set up MySQL database**
   ```bash
   # Create database
   mysql -u root -p
   CREATE DATABASE mboagas_platform;
   CREATE USER 'mboagas_user'@'localhost' IDENTIFIED BY 'SecurePass123!';
   GRANT ALL PRIVILEGES ON mboagas_platform.* TO 'mboagas_user'@'localhost';
   FLUSH PRIVILEGES;
   EXIT;
   ```

5. **Generate Prisma client and run migrations**
   ```bash
   npx prisma generate
   npx prisma db push
   ```

6. **Seed the database (optional)**
   ```bash
   node src/seeds/seedData.js
   ```

## 🚀 Running the Application

### Development
```bash
npm run dev
```

### Production
```bash
npm start
```

The server will start on `http://localhost:5000`

## 📚 API Documentation

### Authentication Endpoints
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/profile` - Get user profile
- `PUT /api/auth/profile` - Update user profile
- `POST /api/auth/change-password` - Change password
- `POST /api/auth/logout` - Logout user

### User Management
- `GET /api/users` - Get all users (Admin only)
- `GET /api/users/:id` - Get user by ID
- `POST /api/users` - Create user (Admin only)
- `PUT /api/users/:id` - Update user
- `DELETE /api/users/:id` - Delete user (Admin only)
- `GET /api/users/suppliers/list` - Get suppliers list
- `GET /api/users/delivery-agents/list` - Get delivery agents list

### Product Management
- `GET /api/products` - Get all products
- `GET /api/products/:id` - Get product by ID
- `POST /api/products` - Create product (Supplier only)
- `PUT /api/products/:id` - Update product
- `DELETE /api/products/:id` - Delete product
- `GET /api/products/my/products` - Get supplier's products
- `GET /api/products/supplier/:supplierId` - Get products by supplier

### Order Management
- `GET /api/orders` - Get orders
- `GET /api/orders/:id` - Get order by ID
- `POST /api/orders` - Create order (Customer only)
- `PATCH /api/orders/:id/status` - Update order status
- `PATCH /api/orders/:id/assign-delivery` - Assign delivery agent
- `PATCH /api/orders/:id/cancel` - Cancel order

### Payment System
- `POST /api/payments/initiate` - Initiate payment
- `GET /api/payments/status/:paymentId` - Check payment status
- `POST /api/payments/webhook` - Campay webhook
- `GET /api/payments/history` - Get payment history
- `PUT /api/payments/confirm-cod/:paymentId` - Confirm cash on delivery

### Chat System
- `GET /api/chats` - Get user's chats
- `GET /api/chats/:id` - Get chat with messages
- `POST /api/chats` - Create chat
- `POST /api/chats/:id/messages` - Send message
- `PATCH /api/chats/:id/messages/read` - Mark messages as read

### Notifications
- `GET /api/notifications` - Get user notifications
- `POST /api/notifications` - Create notification (Admin only)
- `PATCH /api/notifications/:id/read` - Mark as read
- `DELETE /api/notifications/:id` - Delete notification
- `POST /api/notifications/broadcast/:userType` - Broadcast to user type

### Rating System
- `GET /api/ratings` - Get ratings
- `POST /api/ratings` - Create rating (Customer only)
- `PUT /api/ratings/:id` - Update rating
- `DELETE /api/ratings/:id` - Delete rating
- `GET /api/ratings/supplier/:supplierId/summary` - Get supplier rating summary

### File Upload
- `POST /api/upload/profile-image` - Upload profile image
- `POST /api/upload/product-image` - Upload product image
- `POST /api/upload/document` - Upload document
- `POST /api/upload/multiple` - Upload multiple files
- `DELETE /api/upload/file/:filename` - Delete file

## 🔐 Authentication

The API uses JWT (JSON Web Tokens) for authentication. Include the token in the Authorization header:

```
Authorization: Bearer <your-jwt-token>
```

## 👥 User Roles

1. **CUSTOMER**: Can place orders, chat with suppliers/delivery agents, rate services
2. **SUPPLIER**: Can manage products, view orders, chat with customers
3. **DELIVERY_AGENT**: Can view assigned orders, update delivery status, chat with customers
4. **ADMIN**: Full system access, user management, system monitoring

## 💳 Payment Integration

The system integrates with Campay for mobile money payments in Cameroon:

- **Mobile Money**: MTN Mobile Money, Orange Money
- **Cash on Delivery**: Traditional payment method
- **Webhook Support**: Real-time payment status updates

## 🔄 Real-time Features

Socket.IO integration provides:
- Real-time chat messaging
- Live order status updates
- Instant notifications
- Typing indicators
- Online status tracking

## 📁 Project Structure

```
backend/
├── src/
│   ├── config/
│   │   └── database.js          # Database configuration
│   ├── middleware/
│   │   ├── auth.js              # Authentication middleware
│   │   ├── errorHandler.js      # Error handling
│   │   └── upload.js            # File upload middleware
│   ├── routes/
│   │   ├── auth.js              # Authentication routes
│   │   ├── users.js             # User management routes
│   │   ├── products.js          # Product routes
│   │   ├── orders.js            # Order routes
│   │   ├── payments.js          # Payment routes
│   │   ├── chats.js             # Chat routes
│   │   ├── notifications.js     # Notification routes
│   │   ├── ratings.js           # Rating routes
│   │   └── upload.js            # File upload routes
│   ├── services/
│   │   ├── campayService.js     # Campay payment service
│   │   └── socketService.js     # Socket.IO service
│   ├── seeds/
│   │   └── seedData.js          # Database seeding
│   └── server.js                # Main server file
├── prisma/
│   └── schema.prisma            # Database schema
├── uploads/                     # File upload directory
├── .env                         # Environment variables
├── .env.example                 # Environment template
├── package.json                 # Dependencies
└── README.md                    # This file
```

## 🧪 Testing

Run the test suite:
```bash
npm test
```

## 🔒 Security Features

- **JWT Authentication**: Secure token-based authentication
- **Password Hashing**: bcrypt for password security
- **Rate Limiting**: Prevent API abuse
- **CORS Protection**: Cross-origin request security
- **Helmet**: Security headers
- **Input Validation**: Joi schema validation
- **File Upload Security**: Type and size validation

## 🌍 Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `DATABASE_URL` | MySQL connection string | - |
| `JWT_SECRET` | JWT signing secret | - |
| `JWT_EXPIRES_IN` | JWT expiration time | 7d |
| `PORT` | Server port | 5000 |
| `NODE_ENV` | Environment | development |
| `CAMPAY_BASE_URL` | Campay API URL | https://demo.campay.net/api |
| `CAMPAY_APP_USERNAME` | Campay username | - |
| `CAMPAY_APP_PASSWORD` | Campay password | - |
| `MAX_FILE_SIZE` | Max upload size | 5242880 |
| `ALLOWED_ORIGINS` | CORS origins | http://localhost:3000 |

## 📊 Database Schema

The application uses the following main entities:

- **Users**: Base user model with role-based extensions
- **Products**: Gas cylinders and accessories
- **Orders**: Customer orders with items and status tracking
- **Payments**: Payment records with Campay integration
- **Chats**: Real-time messaging between users
- **Notifications**: System notifications
- **Ratings**: Customer reviews and ratings

## 🚀 Deployment

### Using PM2 (Recommended)
```bash
npm install -g pm2
pm2 start ecosystem.config.js
```

### Using Docker
```bash
docker build -t mboagas-backend .
docker run -p 5000:5000 mboagas-backend
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📝 License

This project is licensed under the MIT License.

## 📞 Support

For support and questions:
- Email: support@mboagas.com
- Documentation: [API Docs](https://api.mboagas.com/docs)
- Issues: [GitHub Issues](https://github.com/mboagas/backend/issues)

## 🔄 Version History

- **v1.0.0**: Initial release with core features
- Authentication and user management
- Product and order management
- Payment integration with Campay
- Real-time chat and notifications
- File upload system
- Rating and review system
