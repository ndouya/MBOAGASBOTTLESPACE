const express = require('express');
const Joi = require('joi');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');
const campayService = require('../services/campayService');

const router = express.Router();

// Validation schemas
const initiatePaymentSchema = Joi.object({
  orderId: Joi.string().required(),
  amount: Joi.number().positive().required(),
  paymentMethod: Joi.string().valid('MOBILE_MONEY', 'CASH_ON_DELIVERY').required(),
  phoneNumber: Joi.string().when('paymentMethod', {
    is: 'MOBILE_MONEY',
    then: Joi.required(),
    otherwise: Joi.optional()
  })
});

// Initiate payment - implements processPayment() method from UML
router.post('/initiate', authenticateToken, authorizeRoles('CUSTOMER'), async (req, res, next) => {
  try {
    const { error, value } = initiatePaymentSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        details: error.details
      });
    }

    const { orderId, amount, paymentMethod, phoneNumber } = value;
    const customerId = req.user.customer.id;

    // Verify order belongs to customer
    const order = await prisma.order.findFirst({
      where: {
        id: orderId,
        customerId: customerId
      },
      include: {
        orderItems: {
          include: {
            product: true
          }
        }
      }
    });

    if (!order) {
      throw new AppError('Order not found or unauthorized', 404);
    }

    // Check if order amount matches
    if (Math.abs(order.totalPrice - amount) > 0.01) {
      throw new AppError('Payment amount does not match order total', 400);
    }

    // Check if payment already exists for this order
    const existingPayment = await prisma.payment.findFirst({
      where: {
        orderId: orderId,
        status: { in: ['PENDING', 'COMPLETED'] }
      }
    });

    if (existingPayment) {
      throw new AppError('Payment already initiated for this order', 409);
    }

    let paymentResult = null;
    let campayRef = null;

    // Handle different payment methods
    if (paymentMethod === 'MOBILE_MONEY') {
      // Validate phone number
      if (!campayService.isValidMobileMoneyNumber(phoneNumber)) {
        throw new AppError('Invalid mobile money phone number format', 400);
      }

      const formattedPhone = campayService.formatPhoneNumber(phoneNumber);

      // Initiate Campay payment
      paymentResult = await campayService.initiatePayment({
        amount: amount,
        currency: 'XAF',
        from: formattedPhone,
        description: `Payment for Order ${order.id}`,
        external_reference: order.id,
        return_url: `${process.env.FRONTEND_URL}/payment/success`,
        webhook_url: `${process.env.API_URL}/api/payments/webhook`
      });

      if (!paymentResult.success) {
        throw new AppError(`Payment initiation failed: ${paymentResult.error}`, 400);
      }

      campayRef = paymentResult.reference;
    }

    // Create payment record
    const payment = await prisma.payment.create({
      data: {
        orderId: orderId,
        amount: amount,
        paymentMethod: paymentMethod,
        status: paymentMethod === 'CASH_ON_DELIVERY' ? 'PENDING' : 'PENDING',
        campayRef: campayRef
      }
    });

    // Prepare response based on payment method
    let responseData = {
      paymentId: payment.id,
      orderId: orderId,
      amount: amount,
      paymentMethod: paymentMethod,
      status: payment.status
    };

    if (paymentMethod === 'MOBILE_MONEY' && paymentResult) {
      responseData = {
        ...responseData,
        campayReference: paymentResult.reference,
        ussdCode: paymentResult.ussd_code,
        operator: paymentResult.operator,
        paymentUrl: paymentResult.payment_url
      };
    }

    res.status(201).json({
      success: true,
      message: 'Payment initiated successfully',
      data: responseData
    });

  } catch (error) {
    next(error);
  }
});

// Check payment status - implements checkStatus() method from UML
router.get('/status/:paymentId', authenticateToken, async (req, res, next) => {
  try {
    const { paymentId } = req.params;
    const userId = req.user.id;

    // Get payment with order details
    const payment = await prisma.payment.findUnique({
      where: { id: paymentId },
      include: {
        order: {
          include: {
            customer: {
              include: {
                user: true
              }
            }
          }
        }
      }
    });

    if (!payment) {
      throw new AppError('Payment not found', 404);
    }

    // Check authorization (customer or admin)
    if (req.user.userType !== 'ADMIN' && payment.order.customer.userId !== userId) {
      throw new AppError('Unauthorized access to payment', 403);
    }

    let statusData = {
      paymentId: payment.id,
      orderId: payment.orderId,
      amount: payment.amount,
      paymentMethod: payment.paymentMethod,
      status: payment.status,
      paymentDate: payment.paymentDate
    };

    // For mobile money payments, check Campay status
    if (payment.paymentMethod === 'MOBILE_MONEY' && payment.campayRef) {
      const campayStatus = await campayService.checkPaymentStatus(payment.campayRef);
      
      if (campayStatus.success) {
        // Update payment status if different
        if (campayStatus.status !== payment.status) {
          const updatedPayment = await prisma.payment.update({
            where: { id: paymentId },
            data: {
              status: campayStatus.status,
              ...(campayStatus.status === 'SUCCESSFUL' && { paymentDate: new Date() })
            }
          });

          // Update order status if payment is successful
          if (campayStatus.status === 'SUCCESSFUL') {
            await prisma.order.update({
              where: { id: payment.orderId },
              data: { orderStatus: 'CONFIRMED' }
            });
          }

          statusData.status = updatedPayment.status;
          statusData.paymentDate = updatedPayment.paymentDate;
        }

        statusData.campayDetails = {
          reference: campayStatus.reference,
          operator: campayStatus.operator,
          operatorReference: campayStatus.operator_reference,
          code: campayStatus.code
        };
      }
    }

    res.json({
      success: true,
      data: statusData
    });

  } catch (error) {
    next(error);
  }
});

// Webhook endpoint for Campay notifications
router.post('/webhook', async (req, res, next) => {
  try {
    const webhookData = req.body;
    
    // Process webhook notification
    const processedData = campayService.processWebhookNotification(webhookData);
    
    if (!processedData.success) {
      throw new AppError('Invalid webhook data', 400);
    }

    const { campayReference, status, externalReference } = processedData.data;

    // Find payment by Campay reference
    const payment = await prisma.payment.findFirst({
      where: { campayRef: campayReference },
      include: { order: true }
    });

    if (!payment) {
      console.log(`Payment not found for Campay reference: ${campayReference}`);
      return res.status(200).json({ received: true });
    }

    // Update payment status
    const updatedPayment = await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: status,
        ...(status === 'SUCCESSFUL' && { paymentDate: new Date() })
      }
    });

    // Update order status if payment is successful
    if (status === 'SUCCESSFUL') {
      await prisma.order.update({
        where: { id: payment.orderId },
        data: { orderStatus: 'CONFIRMED' }
      });

      // Create notification for customer
      await prisma.notification.create({
        data: {
          userId: payment.order.customerId,
          message: `Payment successful for Order ${payment.order.id}`,
          isRead: false
        }
      });
    } else if (status === 'FAILED') {
      // Create notification for failed payment
      await prisma.notification.create({
        data: {
          userId: payment.order.customerId,
          message: `Payment failed for Order ${payment.order.id}. Please try again.`,
          isRead: false
        }
      });
    }

    res.status(200).json({ received: true });

  } catch (error) {
    console.error('Webhook processing error:', error);
    res.status(200).json({ received: true }); // Always return 200 to prevent retries
  }
});

// Get payment history for user
router.get('/history', authenticateToken, async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { page = 1, limit = 10, status } = req.query;
    
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    let whereClause = {};
    
    // Filter by user type
    if (req.user.userType === 'CUSTOMER') {
      whereClause.order = {
        customer: {
          userId: userId
        }
      };
    } else if (req.user.userType !== 'ADMIN') {
      throw new AppError('Unauthorized access', 403);
    }

    // Filter by status if provided
    if (status) {
      whereClause.status = status;
    }

    const [payments, total] = await Promise.all([
      prisma.payment.findMany({
        where: whereClause,
        include: {
          order: {
            include: {
              customer: {
                include: {
                  user: {
                    select: {
                      name: true,
                      email: true
                    }
                  }
                }
              },
              orderItems: {
                include: {
                  product: {
                    select: {
                      name: true
                    }
                  }
                }
              }
            }
          }
        },
        orderBy: { paymentDate: 'desc' },
        skip,
        take: parseInt(limit)
      }),
      prisma.payment.count({ where: whereClause })
    ]);

    res.json({
      success: true,
      data: {
        payments,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / parseInt(limit))
        }
      }
    });

  } catch (error) {
    next(error);
  }
});

// Confirm cash on delivery payment (for delivery agents)
router.put('/confirm-cod/:paymentId', authenticateToken, authorizeRoles('DELIVERY_AGENT', 'ADMIN'), async (req, res, next) => {
  try {
    const { paymentId } = req.params;

    const payment = await prisma.payment.findUnique({
      where: { id: paymentId },
      include: { order: true }
    });

    if (!payment) {
      throw new AppError('Payment not found', 404);
    }

    if (payment.paymentMethod !== 'CASH_ON_DELIVERY') {
      throw new AppError('This endpoint is only for cash on delivery payments', 400);
    }

    if (payment.status === 'COMPLETED') {
      throw new AppError('Payment already confirmed', 409);
    }

    // Update payment and order status
    await prisma.$transaction(async (tx) => {
      await tx.payment.update({
        where: { id: paymentId },
        data: {
          status: 'COMPLETED',
          paymentDate: new Date()
        }
      });

      await tx.order.update({
        where: { id: payment.orderId },
        data: { orderStatus: 'DELIVERED' }
      });

      // Create notification
      await tx.notification.create({
        data: {
          userId: payment.order.customerId,
          message: `Cash payment confirmed for Order ${payment.order.id}`,
          isRead: false
        }
      });
    });

    res.json({
      success: true,
      message: 'Cash on delivery payment confirmed successfully'
    });

  } catch (error) {
    next(error);
  }
});

module.exports = router;
