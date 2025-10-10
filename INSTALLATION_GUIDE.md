# Installation & Setup Guide

Complete guide to clone, install, and run the Gas Bottle Delivery Application.

---

## 📋 Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** (v14 or higher) - [Download here](https://nodejs.org/)
- **MySQL** (v5.7 or higher) - [Download here](https://dev.mysql.com/downloads/)
- **Git** - [Download here](https://git-scm.com/)
- **npm** (comes with Node.js)

### Verify Installation

```bash
node --version    # Should show v14.x.x or higher
npm --version     # Should show 6.x.x or higher
mysql --version   # Should show 5.7.x or higher
git --version     # Should show 2.x.x or higher
```

---

## 🚀 Step 1: Clone the Repository

```bash
# Clone the repository
git clone <your-repository-url>

# Navigate to project directory
cd windsurf-project
```

---

## 📦 Step 2: Install Dependencies

```bash
# Install all required packages
npm install
```

This will install:
- Express.js (Web framework)
- Prisma (Database ORM)
- JWT (Authentication)
- Multer (File uploads)
- Axios (HTTP client)
- Nkwa Pay integration
- And all other dependencies

---

## 🗄️ Step 3: Database Setup

### 3.1 Create MySQL Database

Open MySQL command line or MySQL Workbench:

```sql
-- Create database
CREATE DATABASE gas_delivery_db;

-- Verify database was created
SHOW DATABASES;
```

### 3.2 Configure Environment Variables

Create `.env` file from the example:

```bash
# Copy environment template
cp .env.example .env
```

Edit `.env` file with your configuration:

```env
# Database Configuration
DATABASE_URL="mysql://root:your_mysql_password@localhost:3306/gas_delivery_db"

# JWT Configuration
JWT_SECRET="your-super-secret-jwt-key-change-this-in-production"
JWT_EXPIRES_IN="7d"

# Server Configuration
PORT=3000
NODE_ENV="development"

# Admin Default Credentials
ADMIN_EMAIL="admin@gasdelivery.cm"
ADMIN_PASSWORD="Admin@123"

# Nkwa Pay Configuration
NKWA_PAY_API_KEY="78zmngiNttkiaiWLBBRA1"
NKWA_PAY_BASE_URL="https://api.nkwapay.com/v1"

# Application URLs
APP_URL="http://localhost:3000"
FRONTEND_URL="http://localhost:3000"
```

**Important:** Replace `your_mysql_password` with your actual MySQL password.

---

## 🔧 Step 4: Initialize Database

### 4.1 Generate Prisma Client

```bash
npm run prisma:generate
```

### 4.2 Run Database Migrations

```bash
npm run prisma:migrate
```

When prompted for migration name, enter: `init`

This creates all necessary tables:
- users
- products
- orders
- order_items
- deliveries
- addresses
- payments
- inventory
- notifications
- reviews
- promo_codes
- promo_code_usages

### 4.3 Seed Database with Initial Data

```bash
npm run seed
```

This creates:
- ✅ Default admin account
- ✅ Sample supplier account
- ✅ Sample delivery agent
- ✅ Sample customer account
- ✅ All gas bottle products (5 brands)
- ✅ Sample inventory
- ✅ Sample delivery address

---

## ▶️ Step 5: Start the Application

### Development Mode (with auto-reload)

```bash
npm run dev
```

### Production Mode

```bash
npm start
```

You should see:

```
╔═══════════════════════════════════════════════════════╗
║   Gas Bottle Delivery API - Cameroon Market          ║
╚═══════════════════════════════════════════════════════╝

🚀 Server running on port 3000
🌍 Environment: development
📡 API URL: http://localhost:3000
📚 Health Check: http://localhost:3000/health

Ready to accept requests! 🎉
```

---

## ✅ Step 6: Verify Installation

### Test 1: Health Check

Open browser or use curl:

```bash
curl http://localhost:3000/health
```

Expected response:
```json
{
  "status": "OK",
  "timestamp": "2025-10-10T07:16:57.000Z"
}
```

### Test 2: Check API Root

```bash
curl http://localhost:3000
```

Expected response:
```json
{
  "message": "Gas Bottle Delivery API",
  "version": "1.0.0",
  "status": "running"
}
```

---

## 🔐 Default Login Credentials

After seeding, use these credentials to login:

| Role | Email | Password |
|------|-------|----------|
| **Admin** | admin@gasdelivery.cm | Admin@123 |
| **Supplier** | supplier@gasdelivery.cm | Supplier@123 |
| **Delivery Agent** | agent@gasdelivery.cm | Agent@123 |
| **Customer** | customer@gasdelivery.cm | Customer@123 |

---

## 💳 Testing Payment with Nkwa Pay

### Test Phone Number: **655073816**

### Step-by-Step Payment Testing

#### 1. Login as Customer

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "customer@gasdelivery.cm",
    "password": "Customer@123"
  }'
```

**Save the token from response!**

#### 2. Create a Delivery Address (if needed)

```bash
curl -X POST http://localhost:3000/api/customer/addresses \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -H "Content-Type: application/json" \
  -d '{
    "label": "Home",
    "street": "Rue de la Réunification",
    "city": "Douala",
    "region": "Littoral",
    "postalCode": "2035",
    "landmark": "Near Akwa Palace",
    "phone": "+237655073816",
    "isDefault": true
  }'
```

**Save the address ID from response!**

#### 3. Browse Products

```bash
curl http://localhost:3000/api/customer/products \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

**Note product IDs for ordering**

#### 4. Create an Order

```bash
curl -X POST http://localhost:3000/api/customer/orders \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -H "Content-Type: application/json" \
  -d '{
    "items": [
      {
        "productId": "tradex-full-6kg",
        "quantity": 2
      }
    ],
    "deliveryAddressId": "YOUR_ADDRESS_ID_HERE",
    "paymentMethod": "MOBILE_MONEY",
    "notes": "Please call before delivery"
  }'
```

**Save the order ID from response!**

#### 5. Initialize Payment

```bash
curl -X POST http://localhost:3000/api/payments/initialize \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -H "Content-Type: application/json" \
  -d '{
    "orderId": "YOUR_ORDER_ID_HERE"
  }'
```

**Response will include payment URL**

#### 6. Process Mobile Money Payment

```bash
curl -X POST http://localhost:3000/api/payments/mobile-money \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -H "Content-Type: application/json" \
  -d '{
    "orderId": "YOUR_ORDER_ID_HERE",
    "phoneNumber": "+237655073816",
    "provider": "MTN"
  }'
```

**Test Numbers:**
- MTN: +237655073816
- Orange: +237655073816

**Response includes:**
```json
{
  "message": "Mobile money payment initiated",
  "reference": "ORDER-ABC123-XYZ",
  "status": "pending",
  "data": {
    "payment_url": "https://...",
    "transaction_id": "..."
  }
}
```

#### 7. Verify Payment Status

```bash
curl http://localhost:3000/api/payments/verify/ORDER-ABC123-XYZ \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

#### 8. Check Payment History

```bash
curl http://localhost:3000/api/payments/history/YOUR_ORDER_ID_HERE \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

---

## 🧪 Complete Testing Workflow

### Scenario 1: Customer Places Order with Payment

```bash
# 1. Login
TOKEN=$(curl -s -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"customer@gasdelivery.cm","password":"Customer@123"}' \
  | grep -o '"token":"[^"]*' | cut -d'"' -f4)

# 2. Get products
curl http://localhost:3000/api/customer/products \
  -H "Authorization: Bearer $TOKEN"

# 3. Create order
ORDER_ID=$(curl -s -X POST http://localhost:3000/api/customer/orders \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "items": [{"productId": "tradex-full-6kg", "quantity": 1}],
    "deliveryAddressId": "address-id",
    "paymentMethod": "MOBILE_MONEY"
  }' | grep -o '"id":"[^"]*' | cut -d'"' -f4)

# 4. Pay with mobile money
curl -X POST http://localhost:3000/api/payments/mobile-money \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{
    \"orderId\": \"$ORDER_ID\",
    \"phoneNumber\": \"+237655073816\",
    \"provider\": \"MTN\"
  }"
```

### Scenario 2: Supplier Accepts Order

```bash
# 1. Login as supplier
SUPPLIER_TOKEN=$(curl -s -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"supplier@gasdelivery.cm","password":"Supplier@123"}' \
  | grep -o '"token":"[^"]*' | cut -d'"' -f4)

# 2. View pending orders
curl http://localhost:3000/api/supplier/orders?status=PENDING \
  -H "Authorization: Bearer $SUPPLIER_TOKEN"

# 3. Accept order
curl -X POST http://localhost:3000/api/supplier/orders/ORDER_ID/accept \
  -H "Authorization: Bearer $SUPPLIER_TOKEN"
```

---

## 🛠️ Useful Commands

### Database Management

```bash
# Open Prisma Studio (Database GUI)
npm run prisma:studio
# Opens at http://localhost:5555

# Reset database (WARNING: Deletes all data)
npx prisma migrate reset

# Create new migration
npm run prisma:migrate

# Re-seed database
npm run seed
```

### Development

```bash
# Start with auto-reload
npm run dev

# Check for errors
npm run lint  # if configured

# View logs
# Server logs appear in console
```

---

## 📱 Testing with Postman

### Import Collection

1. Open Postman
2. Click **Import**
3. Select `postman_collection.json` from project root
4. Set environment variable:
   - `baseUrl`: `http://localhost:3000/api`
   - `token`: (will be set automatically after login)

### Test Flow in Postman

1. **Authentication** → Login
2. **Customer** → Get Products
3. **Customer** → Create Order
4. **Payments** → Process Mobile Money
5. **Payments** → Verify Payment

---

## 🐛 Troubleshooting

### Issue: Cannot connect to database

**Solution:**
```bash
# Check MySQL is running
mysql -u root -p

# Verify DATABASE_URL in .env
# Format: mysql://username:password@localhost:3306/database_name
```

### Issue: Port 3000 already in use

**Solution:**
```bash
# Change PORT in .env to 3001 or another port
PORT=3001

# Or kill process using port 3000 (Windows)
netstat -ano | findstr :3000
taskkill /PID <PID> /F
```

### Issue: Prisma Client not generated

**Solution:**
```bash
npm run prisma:generate
```

### Issue: Migration failed

**Solution:**
```bash
# Reset and re-run migrations
npx prisma migrate reset
npm run prisma:migrate
npm run seed
```

### Issue: Payment fails

**Solution:**
- Verify Nkwa Pay API key in `.env`
- Check phone number format: +237XXXXXXXXX
- Ensure order status is PENDING
- Check server logs for errors

---

## 📊 Monitoring & Logs

### View Server Logs

Server logs appear in the console where you ran `npm run dev`

### Database Inspection

```bash
# Open Prisma Studio
npm run prisma:studio

# Or use MySQL Workbench
# Connect to: localhost:3306
# Database: gas_delivery_db
```

### Check Application Status

```bash
# Health check
curl http://localhost:3000/health

# API status
curl http://localhost:3000
```

---

## 🔒 Security Notes

### Before Production Deployment

1. **Change JWT_SECRET** to a strong random string
2. **Update all default passwords**
3. **Enable HTTPS**
4. **Configure CORS** for specific origins
5. **Set up rate limiting**
6. **Enable security headers** (helmet.js)
7. **Set up monitoring** and error tracking
8. **Configure database backups**

---

## 📚 Additional Resources

- **API Documentation**: See `README.md`
- **Testing Guide**: See `API_TESTING_GUIDE.md`
- **New Features**: See `NEW_FEATURES.txt`
- **Brands & Images**: See `BRANDS_AND_IMAGES.txt`
- **Deployment Guide**: See `DEPLOYMENT.md`

---

## 🎉 Success!

If you've completed all steps successfully:

✅ Server is running on http://localhost:3000
✅ Database is set up with sample data
✅ Default users are created
✅ Products are available
✅ Payment system is configured
✅ Ready to test with phone: **+237655073816**

### Quick Test

```bash
# Test complete flow
curl http://localhost:3000/health && \
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"customer@gasdelivery.cm","password":"Customer@123"}'
```

If both commands succeed, your installation is complete! 🚀

---

## 💡 Next Steps

1. **Explore the API** using Postman or curl
2. **Test payment** with phone +237655073816
3. **Create your own products** via admin panel
4. **Upload product images**
5. **Create promo codes**
6. **Build your frontend** application

---

## 📞 Support

For issues or questions:
- Check troubleshooting section above
- Review documentation files
- Check server logs for errors
- Inspect database with Prisma Studio

---

**Happy Coding! 🎊**
