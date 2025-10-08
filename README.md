# Mboagasbottlespace - Gas Bottle Delivery Platform

A comprehensive gas bottle delivery platform for Cameroon, serving clients, suppliers, admin, and delivery agents with role-based dashboards. Mboagasbottlespace connects you with authentic Cameroonian gas brands including TRADEX, TOTAL GAS, SCTM, and BOCOM GAS.

## 🌟 Features

### For Clients
- Browse gas bottle catalog from major Cameroon brands (TRADEX, TOTAL GAS, SCTM, BOCOM GAS)
- Multiple sizes available: 6kg, 12kg, 15kg, 38kg
- Order full bottles or exchange empty ones
- Track delivery status in real-time
- Manage multiple delivery addresses
- View order history and reorder easily

### For Suppliers
- Inventory management
- Order processing
- Stock level monitoring
- Sales analytics
- Delivery coordination

### For Admin
- Platform overview
- User management
- Order monitoring
- System alerts
- Performance analytics

### For Delivery Agents
- Route optimization
- Delivery tracking
- Customer communication
- Performance metrics
- Navigation support

## 🏗️ Technology Stack

- **Frontend**: Next.js 15 with App Router
- **Language**: TypeScript 5
- **Styling**: Tailwind CSS 4 with shadcn/ui
- **Database**: MySQL with Prisma ORM
- **UI Components**: Complete shadcn/ui component set
- **State Management**: Zustand & TanStack Query
- **Real-time**: Socket.io support
- **Images**: SVG assets for brands and products

## 📱 Pricing (FCFA)

### Full Gas Bottles
- 6kg: 13,500 FCFA
- 12kg: 23,000 FCFA
- 15kg: 27,500 FCFA  
- 38kg: 68,500 FCFA

### Empty Bottle Exchange
- 6kg: 3,500 FCFA

### Prerequisites
- Node.js 18+
- MySQL database
- npm or yarn

### 1. Setup Backend (API Server)

```bash
cd backend
npm install
cp env.example .env
# Edit .env with your database credentials

# Setup database
npm run db:generate
npm run db:push
npm run db:seed

# Start backend server
npm run dev
```

Backend runs on `http://localhost:5000`

### 2. Setup Frontend (Next.js)

```bash
# From project root
npm install

# Start frontend
npm run dev
```

Frontend runs on `http://localhost:3000`

## 🔧 Architecture

### Backend (Express.js)
- **Port**: 5000
- **API Base**: `http://localhost:5000/api`
- **WebSocket**: Socket.IO for real-time features
- **Database**: Prisma ORM with MySQL
- **Authentication**: Token-based with role management

### Frontend (Next.js)
- **Port**: 3000
- **Framework**: Next.js 15 with React 19
- **Styling**: Tailwind CSS + Radix UI
- **State**: React Context + localStorage
- **Real-time**: Socket.IO client

## 📡 API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration
- `GET /api/auth/me` - Get current user

A React Native mobile app is planned for future development to provide:
- On-the-go ordering
- Real-time delivery tracking
- Push notifications
- Offline support

## 🔐 Security Features

- Role-based access control
- Secure API endpoints
- Data validation
- Input sanitization

## 📊 Analytics

- Sales tracking
- Delivery performance metrics
- Customer behavior analysis
- Revenue reporting

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Open a pull request

## 📄 License

This project is licensed under the MIT License.

## 📞 Support

For support, contact:
- Email: support@mboagas.cm
- Phone: +237 6 99 00 11 22
- Address: Bonanjo, Douala, Cameroon
- Website: www.mboagasbottlespace.cm

---

Built with ❤️ for Cameroon 🇨🇲