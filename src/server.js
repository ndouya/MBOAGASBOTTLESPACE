const app = require('./app');
const prisma = require('./config/database');

const PORT = process.env.PORT || 3000;

const server = app.listen(PORT, () => {
  console.log(`
╔═══════════════════════════════════════════════════════╗
║   Gas Bottle Delivery API - Cameroon Market          ║
╚═══════════════════════════════════════════════════════╝

🚀 Server running on port ${PORT}
🌍 Environment: ${process.env.NODE_ENV || 'development'}
📡 API URL: http://localhost:${PORT}
📚 Health Check: http://localhost:${PORT}/health

Available Endpoints:
  - POST   /api/auth/register
  - POST   /api/auth/login
  - GET    /api/auth/profile
  
  Customer Routes:
  - GET    /api/customer/products
  - POST   /api/customer/orders
  - GET    /api/customer/orders
  - GET    /api/customer/addresses
  
  Supplier Routes:
  - GET    /api/supplier/dashboard
  - GET    /api/supplier/inventory
  - GET    /api/supplier/orders
  - POST   /api/supplier/orders/:id/accept
  
  Delivery Agent Routes:
  - GET    /api/agent/dashboard
  - GET    /api/agent/deliveries
  - POST   /api/agent/deliveries/:id/start
  - POST   /api/agent/deliveries/:id/complete
  
  Admin Routes:
  - GET    /api/admin/dashboard
  - GET    /api/admin/users
  - GET    /api/admin/orders
  - GET    /api/admin/analytics

Ready to accept requests! 🎉
  `);
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM signal received: closing HTTP server');
  server.close(async () => {
    console.log('HTTP server closed');
    await prisma.$disconnect();
    process.exit(0);
  });
});

process.on('SIGINT', async () => {
  console.log('\nSIGINT signal received: closing HTTP server');
  server.close(async () => {
    console.log('HTTP server closed');
    await prisma.$disconnect();
    process.exit(0);
  });
});
