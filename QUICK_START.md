# Quick Start Guide

Get your Gas Bottle Delivery API up and running in 5 minutes!

## Prerequisites Check

Before starting, ensure you have:
- ✅ Node.js installed (v14+): Run `node --version`
- ✅ MySQL installed and running: Run `mysql --version`
- ✅ npm or yarn installed: Run `npm --version`

## Installation Steps

### 1. Install Dependencies (1 minute)

```bash
npm install
```

### 2. Setup Environment (1 minute)

Create `.env` file:
```bash
cp .env.example .env
```

Edit `.env` with your MySQL credentials:
```env
DATABASE_URL="mysql://root:yourpassword@localhost:3306/gas_delivery_db"
JWT_SECRET="your-secret-key-change-this"
PORT=3000
```

### 3. Create Database (30 seconds)

Open MySQL and run:
```sql
CREATE DATABASE gas_delivery_db;
```

Or via command line:
```bash
mysql -u root -p -e "CREATE DATABASE gas_delivery_db;"
```

### 4. Setup Database Schema (1 minute)

```bash
npm run prisma:generate
npm run prisma:migrate
```

When prompted for migration name, enter: `init`

### 5. Seed Initial Data (30 seconds)

```bash
npm run seed
```

This creates:
- ✅ Admin account
- ✅ Sample supplier
- ✅ Sample delivery agent
- ✅ Sample customer
- ✅ All products with Cameroon pricing
- ✅ Sample inventory

### 6. Start the Server (30 seconds)

```bash
npm run dev
```

You should see:
```
🚀 Server running on port 3000
📡 API URL: http://localhost:3000
Ready to accept requests! 🎉
```

## Test Your Installation

### Test 1: Health Check
Open browser or run:
```bash
curl http://localhost:3000/health
```

Expected: `{"status":"OK","timestamp":"..."}`

### Test 2: Login
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"customer@gasdelivery.cm\",\"password\":\"Customer@123\"}"
```

Expected: JSON with user info and token

### Test 3: Get Products
Replace `YOUR_TOKEN` with token from Test 2:
```bash
curl http://localhost:3000/api/customer/products \
  -H "Authorization: Bearer YOUR_TOKEN"
```

Expected: List of gas bottle products

## Default Login Credentials

| Role | Email | Password |
|------|-------|----------|
| 👤 Customer | customer@gasdelivery.cm | Customer@123 |
| 🏪 Supplier | supplier@gasdelivery.cm | Supplier@123 |
| 🚚 Agent | agent@gasdelivery.cm | Agent@123 |
| 👨‍💼 Admin | admin@gasdelivery.cm | Admin@123 |

## Next Steps

### Option 1: Use Postman/Thunder Client
1. Import endpoints from `API_TESTING_GUIDE.md`
2. Create environment with base URL: `http://localhost:3000`
3. Start testing!

### Option 2: Use Prisma Studio
```bash
npm run prisma:studio
```
Opens database GUI at `http://localhost:5555`

### Option 3: Build Your Frontend
Connect your React/Vue/Angular app to:
- Base URL: `http://localhost:3000/api`
- Auth: JWT Bearer token
- See `README.md` for all endpoints

## Common Issues & Solutions

### Issue: "Cannot connect to database"
**Solution:**
- Check MySQL is running: `mysql -u root -p`
- Verify DATABASE_URL in `.env`
- Check database exists: `SHOW DATABASES;`

### Issue: "Port 3000 already in use"
**Solution:**
- Change PORT in `.env` to 3001 or another port
- Or stop the process using port 3000

### Issue: "Prisma Client not generated"
**Solution:**
```bash
npm run prisma:generate
```

### Issue: "Migration failed"
**Solution:**
```bash
# Reset database (WARNING: Deletes all data)
npx prisma migrate reset

# Then re-run migrations
npm run prisma:migrate
npm run seed
```

## Project Structure Overview

```
windsurf-project/
├── src/
│   ├── controllers/     # Business logic
│   ├── routes/          # API endpoints
│   ├── middleware/      # Auth & validation
│   └── config/          # Database config
├── prisma/
│   ├── schema.prisma    # Database schema
│   └── seed.js          # Initial data
├── .env                 # Your config (create this)
└── package.json         # Dependencies
```

## Development Workflow

### Making Changes

1. **Modify database schema**: Edit `prisma/schema.prisma`
2. **Create migration**: `npm run prisma:migrate`
3. **Update code**: Edit controllers/routes
4. **Test**: Server auto-reloads with nodemon

### Adding New Features

1. Update Prisma schema if needed
2. Create/update controller
3. Create/update route
4. Test with Postman/curl
5. Update documentation

## Useful Commands

```bash
# Development
npm run dev              # Start with auto-reload
npm start               # Start production mode

# Database
npm run prisma:studio   # Open database GUI
npm run prisma:migrate  # Create migration
npm run seed            # Seed data

# Prisma
npx prisma format       # Format schema file
npx prisma validate     # Validate schema
npx prisma db push      # Push schema without migration
```

## API Endpoints Summary

### Public
- `POST /api/auth/register` - Register customer
- `POST /api/auth/login` - Login

### Customer (Auth Required)
- `GET /api/customer/products` - Browse products
- `POST /api/customer/orders` - Place order
- `GET /api/customer/orders` - View orders
- `POST /api/customer/addresses` - Add address

### Supplier (Auth Required)
- `GET /api/supplier/dashboard` - Dashboard
- `GET /api/supplier/orders` - View orders
- `POST /api/supplier/orders/:id/accept` - Accept order
- `PUT /api/supplier/inventory` - Update stock

### Agent (Auth Required)
- `GET /api/agent/deliveries` - View deliveries
- `POST /api/agent/deliveries/:id/start` - Start delivery
- `POST /api/agent/deliveries/:id/complete` - Complete

### Admin (Auth Required)
- `GET /api/admin/dashboard` - Dashboard
- `GET /api/admin/users` - Manage users
- `GET /api/admin/analytics` - View analytics

## Need Help?

1. Check `README.md` for detailed documentation
2. Check `API_TESTING_GUIDE.md` for testing examples
3. Use Prisma Studio to inspect database
4. Check server logs for errors

## Production Deployment Checklist

Before deploying to production:

- [ ] Change JWT_SECRET to strong random string
- [ ] Set NODE_ENV=production
- [ ] Use production database
- [ ] Enable HTTPS
- [ ] Set up proper CORS origins
- [ ] Configure rate limiting
- [ ] Set up monitoring/logging
- [ ] Backup database regularly
- [ ] Change all default passwords

---

**🎉 You're all set! Start building amazing features!**

For detailed API documentation, see `README.md`
For testing guide, see `API_TESTING_GUIDE.md`
