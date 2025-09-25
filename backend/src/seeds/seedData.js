const bcrypt = require('bcryptjs');
const { prisma } = require('../config/database');

const seedData = async () => {
  try {
    console.log('🌱 Starting database seeding...');

    // Clear existing data (in reverse order of dependencies)
    await prisma.notification.deleteMany();
    await prisma.message.deleteMany();
    await prisma.chat.deleteMany();
    await prisma.rating.deleteMany();
    await prisma.payment.deleteMany();
    await prisma.orderItem.deleteMany();
    await prisma.order.deleteMany();
    await prisma.product.deleteMany();
    await prisma.customer.deleteMany();
    await prisma.supplier.deleteMany();
    await prisma.deliveryAgent.deleteMany();
    await prisma.admin.deleteMany();
    await prisma.user.deleteMany();

    console.log('🗑️ Cleared existing data');

    // Hash password for all users
    const hashedPassword = await bcrypt.hash('password123', 12);

    // Create Admin User
    const adminUser = await prisma.user.create({
      data: {
        email: 'admin@mboagas.com',
        password: hashedPassword,
        name: 'System Administrator',
        phoneNumber: '+237670000001',
        address: 'Yaoundé, Cameroon',
        userType: 'ADMIN',
        isActive: true
      }
    });

    await prisma.admin.create({
      data: {
        userId: adminUser.id
      }
    });

    console.log('👑 Created admin user');

    // Create Suppliers
    const supplier1User = await prisma.user.create({
      data: {
        email: 'supplier1@mboagas.com',
        password: hashedPassword,
        name: 'Jean Mballa',
        phoneNumber: '+237670000002',
        address: 'Douala, Cameroon',
        userType: 'SUPPLIER',
        isActive: true
      }
    });

    const supplier1 = await prisma.supplier.create({
      data: {
        userId: supplier1User.id,
        companyName: 'Mballa Gas Supplies',
        businessLicense: 'BL-2024-001'
      }
    });

    const supplier2User = await prisma.user.create({
      data: {
        email: 'supplier2@mboagas.com',
        password: hashedPassword,
        name: 'Marie Nguema',
        phoneNumber: '+237670000003',
        address: 'Yaoundé, Cameroon',
        userType: 'SUPPLIER',
        isActive: true
      }
    });

    const supplier2 = await prisma.supplier.create({
      data: {
        userId: supplier2User.id,
        companyName: 'Nguema Gas Distribution',
        businessLicense: 'BL-2024-002'
      }
    });

    console.log('🏭 Created suppliers');

    // Create Delivery Agents
    const deliveryAgent1User = await prisma.user.create({
      data: {
        email: 'delivery1@mboagas.com',
        password: hashedPassword,
        name: 'Paul Essomba',
        phoneNumber: '+237670000004',
        address: 'Douala, Cameroon',
        userType: 'DELIVERY_AGENT',
        isActive: true
      }
    });

    const deliveryAgent1 = await prisma.deliveryAgent.create({
      data: {
        userId: deliveryAgent1User.id,
        vehicleInfo: 'Motorcycle - Yamaha 125cc',
        licenseNumber: 'DL-2024-001'
      }
    });

    const deliveryAgent2User = await prisma.user.create({
      data: {
        email: 'delivery2@mboagas.com',
        password: hashedPassword,
        name: 'Grace Atangana',
        phoneNumber: '+237670000005',
        address: 'Yaoundé, Cameroon',
        userType: 'DELIVERY_AGENT',
        isActive: true
      }
    });

    const deliveryAgent2 = await prisma.deliveryAgent.create({
      data: {
        userId: deliveryAgent2User.id,
        vehicleInfo: 'Pickup Truck - Toyota Hilux',
        licenseNumber: 'DL-2024-002'
      }
    });

    console.log('🚚 Created delivery agents');

    // Create Customers
    const customer1User = await prisma.user.create({
      data: {
        email: 'customer1@example.com',
        password: hashedPassword,
        name: 'Alice Nkomo',
        phoneNumber: '+237670000006',
        address: 'Bonanjo, Douala',
        userType: 'CUSTOMER',
        isActive: true
      }
    });

    const customer1 = await prisma.customer.create({
      data: {
        userId: customer1User.id,
        latitude: 4.0511,
        longitude: 9.7679
      }
    });

    const customer2User = await prisma.user.create({
      data: {
        email: 'customer2@example.com',
        password: hashedPassword,
        name: 'Robert Biya',
        phoneNumber: '+237670000007',
        address: 'Bastos, Yaoundé',
        userType: 'CUSTOMER',
        isActive: true
      }
    });

    const customer2 = await prisma.customer.create({
      data: {
        userId: customer2User.id,
        latitude: 3.8480,
        longitude: 11.5021
      }
    });

    const customer3User = await prisma.user.create({
      data: {
        email: 'customer3@example.com',
        password: hashedPassword,
        name: 'Sarah Fouda',
        phoneNumber: '+237670000008',
        address: 'Akwa, Douala',
        userType: 'CUSTOMER',
        isActive: true
      }
    });

    const customer3 = await prisma.customer.create({
      data: {
        userId: customer3User.id,
        latitude: 4.0435,
        longitude: 9.7095
      }
    });

    console.log('👥 Created customers');

    // Create Products
    const products = await prisma.product.createMany({
      data: [
        {
          name: '6kg Gas Cylinder',
          description: 'Standard 6kg cooking gas cylinder with regulator',
          price: 8500,
          imageUrl: '/uploads/products/6kg-cylinder.jpg',
          supplierId: supplier1.id
        },
        {
          name: '12kg Gas Cylinder',
          description: 'Large 12kg cooking gas cylinder for families',
          price: 15000,
          imageUrl: '/uploads/products/12kg-cylinder.jpg',
          supplierId: supplier1.id
        },
        {
          name: '3kg Gas Cylinder',
          description: 'Small 3kg portable gas cylinder',
          price: 4500,
          imageUrl: '/uploads/products/3kg-cylinder.jpg',
          supplierId: supplier1.id
        },
        {
          name: '6kg Gas Cylinder Premium',
          description: 'Premium 6kg cooking gas cylinder with safety valve',
          price: 9000,
          imageUrl: '/uploads/products/6kg-premium.jpg',
          supplierId: supplier2.id
        },
        {
          name: '12kg Gas Cylinder Premium',
          description: 'Premium 12kg cooking gas cylinder with enhanced safety',
          price: 16500,
          imageUrl: '/uploads/products/12kg-premium.jpg',
          supplierId: supplier2.id
        },
        {
          name: 'Gas Regulator',
          description: 'High-quality gas regulator with safety features',
          price: 2500,
          imageUrl: '/uploads/products/regulator.jpg',
          supplierId: supplier2.id
        }
      ]
    });

    console.log('🛢️ Created products');

    // Get created products for orders
    const allProducts = await prisma.product.findMany();

    // Create Orders
    const order1 = await prisma.order.create({
      data: {
        customerId: customer1.id,
        deliveryAgentId: deliveryAgent1.id,
        orderStatus: 'DELIVERED',
        totalPrice: 23500,
        deliveryAddress: 'Bonanjo, Douala - Near Total Station',
        notes: 'Call when you arrive',
        createdAt: new Date('2024-01-15')
      }
    });

    // Create order items for order1
    await prisma.orderItem.createMany({
      data: [
        {
          orderId: order1.id,
          productId: allProducts[0].id, // 6kg cylinder
          quantity: 1,
          unitPrice: 8500,
          totalPrice: 8500
        },
        {
          orderId: order1.id,
          productId: allProducts[1].id, // 12kg cylinder
          quantity: 1,
          unitPrice: 15000,
          totalPrice: 15000
        }
      ]
    });

    const order2 = await prisma.order.create({
      data: {
        customerId: customer2.id,
        orderStatus: 'PENDING',
        totalPrice: 18000,
        deliveryAddress: 'Bastos, Yaoundé - Apartment 3B',
        notes: 'Delivery between 2-4 PM',
        createdAt: new Date('2024-01-20')
      }
    });

    await prisma.orderItem.createMany({
      data: [
        {
          orderId: order2.id,
          productId: allProducts[3].id, // 6kg premium
          quantity: 2,
          unitPrice: 9000,
          totalPrice: 18000
        }
      ]
    });

    const order3 = await prisma.order.create({
      data: {
        customerId: customer3.id,
        deliveryAgentId: deliveryAgent2.id,
        orderStatus: 'OUT_FOR_DELIVERY',
        totalPrice: 7000,
        deliveryAddress: 'Akwa, Douala - Office Building',
        createdAt: new Date('2024-01-22')
      }
    });

    await prisma.orderItem.createMany({
      data: [
        {
          orderId: order3.id,
          productId: allProducts[2].id, // 3kg cylinder
          quantity: 1,
          unitPrice: 4500,
          totalPrice: 4500
        },
        {
          orderId: order3.id,
          productId: allProducts[5].id, // regulator
          quantity: 1,
          unitPrice: 2500,
          totalPrice: 2500
        }
      ]
    });

    console.log('📦 Created orders');

    // Create Payments
    await prisma.payment.create({
      data: {
        orderId: order1.id,
        amount: 23500,
        paymentMethod: 'MOBILE_MONEY',
        status: 'COMPLETED',
        campayRef: 'CP-2024-001',
        paymentDate: new Date('2024-01-15')
      }
    });

    await prisma.payment.create({
      data: {
        orderId: order2.id,
        amount: 18000,
        paymentMethod: 'CASH_ON_DELIVERY',
        status: 'PENDING'
      }
    });

    console.log('💳 Created payments');

    // Create Ratings
    await prisma.rating.create({
      data: {
        customerId: customer1.id,
        supplierId: supplier1.id,
        orderId: order1.id,
        ratingValue: 5,
        comment: 'Excellent service! Fast delivery and quality products.',
        createdAt: new Date('2024-01-16')
      }
    });

    console.log('⭐ Created ratings');

    // Create Chats
    const chat1 = await prisma.chat.create({
      data: {
        user1Id: customer1User.id,
        user2Id: supplier1User.id,
        chatType: 'CUSTOMER_SUPPLIER',
        isActive: true
      }
    });

    const chat2 = await prisma.chat.create({
      data: {
        user1Id: customer3User.id,
        user2Id: deliveryAgent2User.id,
        chatType: 'CUSTOMER_DELIVERY',
        isActive: true
      }
    });

    // Create Messages
    await prisma.message.createMany({
      data: [
        {
          chatId: chat1.id,
          senderId: customer1User.id,
          content: 'Hello, I would like to place an order for gas cylinders.',
          messageType: 'TEXT',
          isRead: true,
          createdAt: new Date('2024-01-14T10:00:00Z')
        },
        {
          chatId: chat1.id,
          senderId: supplier1User.id,
          content: 'Hello! Sure, what sizes do you need?',
          messageType: 'TEXT',
          isRead: true,
          createdAt: new Date('2024-01-14T10:05:00Z')
        },
        {
          chatId: chat1.id,
          senderId: customer1User.id,
          content: 'I need one 6kg and one 12kg cylinder please.',
          messageType: 'TEXT',
          isRead: true,
          createdAt: new Date('2024-01-14T10:10:00Z')
        },
        {
          chatId: chat2.id,
          senderId: customer3User.id,
          content: 'Hi, when will my order be delivered?',
          messageType: 'TEXT',
          isRead: false,
          createdAt: new Date('2024-01-22T14:30:00Z')
        },
        {
          chatId: chat2.id,
          senderId: deliveryAgent2User.id,
          content: 'I am on my way to your location. ETA 15 minutes.',
          messageType: 'TEXT',
          isRead: false,
          createdAt: new Date('2024-01-22T14:35:00Z')
        }
      ]
    });

    console.log('💬 Created chats and messages');

    // Create Notifications
    await prisma.notification.createMany({
      data: [
        {
          userId: customer1User.id,
          message: 'Your order has been delivered successfully!',
          type: 'SUCCESS',
          isRead: true,
          createdAt: new Date('2024-01-15T16:00:00Z')
        },
        {
          userId: customer2User.id,
          message: 'Your order is being prepared by the supplier.',
          type: 'INFO',
          isRead: false,
          createdAt: new Date('2024-01-20T11:00:00Z')
        },
        {
          userId: customer3User.id,
          message: 'Your order is out for delivery!',
          type: 'INFO',
          isRead: false,
          createdAt: new Date('2024-01-22T14:00:00Z')
        },
        {
          userId: supplier1User.id,
          message: 'New 5-star rating received from Alice Nkomo',
          type: 'SUCCESS',
          isRead: false,
          createdAt: new Date('2024-01-16T09:00:00Z')
        },
        {
          userId: supplier2User.id,
          message: 'New order received: Order #2',
          type: 'INFO',
          isRead: false,
          createdAt: new Date('2024-01-20T10:30:00Z')
        },
        {
          userId: deliveryAgent2User.id,
          message: 'You have been assigned to deliver Order #3',
          type: 'INFO',
          isRead: false,
          createdAt: new Date('2024-01-22T13:00:00Z')
        }
      ]
    });

    console.log('🔔 Created notifications');

    console.log('✅ Database seeding completed successfully!');
    console.log('\n📊 Summary:');
    console.log('- 1 Admin user');
    console.log('- 2 Suppliers with 6 products');
    console.log('- 2 Delivery agents');
    console.log('- 3 Customers');
    console.log('- 3 Orders with items');
    console.log('- 2 Payments');
    console.log('- 1 Rating');
    console.log('- 2 Chats with 5 messages');
    console.log('- 6 Notifications');
    console.log('\n🔐 Login Credentials:');
    console.log('Admin: admin@mboagas.com / password123');
    console.log('Supplier 1: supplier1@mboagas.com / password123');
    console.log('Supplier 2: supplier2@mboagas.com / password123');
    console.log('Delivery 1: delivery1@mboagas.com / password123');
    console.log('Delivery 2: delivery2@mboagas.com / password123');
    console.log('Customer 1: customer1@example.com / password123');
    console.log('Customer 2: customer2@example.com / password123');
    console.log('Customer 3: customer3@example.com / password123');

  } catch (error) {
    console.error('❌ Error seeding database:', error);
    throw error;
  }
};

module.exports = { seedData };

// Run seeding if this file is executed directly
if (require.main === module) {
  seedData()
    .then(() => {
      console.log('🎉 Seeding completed!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Seeding failed:', error);
      process.exit(1);
    });
}
