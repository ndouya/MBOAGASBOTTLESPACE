const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// Test database connection
router.get('/test-db', async (req, res) => {
    try {
        // Test basic connection
        await prisma.$connect();
        
        // Count records in each table
        const stats = {
            users: await prisma.user.count(),
            customers: await prisma.customer.count(),
            suppliers: await prisma.supplier.count(),
            deliveryAgents: await prisma.deliveryAgent.count(),
            products: await prisma.product.count(),
            orders: await prisma.order.count(),
            chats: await prisma.chat.count(),
            messages: await prisma.message.count(),
            notifications: await prisma.notification.count()
        };

        res.json({
            success: true,
            message: 'Database connection successful!',
            databaseStats: stats,
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error('Database connection error:', error);
        res.status(500).json({
            success: false,
            message: 'Database connection failed',
            error: error.message
        });
    } finally {
        await prisma.$disconnect();
    }
});

// Create test user
router.post('/test-user', async (req, res) => {
    try {
        const testUser = await prisma.user.create({
            data: {
                email: 'test@mboagasbottlespace.com',
                password: 'test123',
                name: 'Test User',
                phoneNumber: '+237123456789',
                userType: 'CUSTOMER',
                customer: {
                    create: {
                        latitude: 3.848,
                        longitude: 11.502
                    }
                }
            },
            include: {
                customer: true
            }
        });

        res.json({
            success: true,
            message: 'Test user created successfully!',
            user: {
                id: testUser.id,
                email: testUser.email,
                name: testUser.name,
                userType: testUser.userType,
                customer: testUser.customer
            }
        });
    } catch (error) {
        console.error('Test user creation error:', error);
        
        if (error.code === 'P2002') {
            res.status(400).json({
                success: false,
                message: 'Test user already exists',
                error: 'Email already in use'
            });
        } else {
            res.status(500).json({
                success: false,
                message: 'Failed to create test user',
                error: error.message
            });
        }
    }
});

// Clean up test data
router.delete('/cleanup-test', async (req, res) => {
    try {
        const deleted = await prisma.user.deleteMany({
            where: {
                email: 'test@mboagasbottlespace.com'
            }
        });

        res.json({
            success: true,
            message: `Cleaned up ${deleted.count} test records`,
            deletedCount: deleted.count
        });
    } catch (error) {
        console.error('Cleanup error:', error);
        res.status(500).json({
            success: false,
            message: 'Cleanup failed',
            error: error.message
        });
    }
});

module.exports = router;
