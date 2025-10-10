const paymentService = require('../services/paymentService');
const prisma = require('../config/database');

// Initialize payment
const initializePayment = async (req, res) => {
  try {
    const { orderId } = req.body;
    const customerId = req.user.id;

    // Get order details
    const order = await prisma.order.findFirst({
      where: {
        id: orderId,
        customerId,
      },
      include: {
        customer: true,
      },
    });

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    if (order.paymentStatus === 'COMPLETED') {
      return res.status(400).json({ error: 'Order already paid' });
    }

    // Initialize payment with Nkwa Pay
    const paymentResult = await paymentService.initializePayment({
      orderId: order.id,
      amount: order.totalAmount,
      customerPhone: order.customer.phone,
      customerEmail: order.customer.email,
      customerName: `${order.customer.firstName} ${order.customer.lastName}`,
    });

    if (!paymentResult.success) {
      return res.status(400).json({ error: paymentResult.error });
    }

    res.json({
      message: 'Payment initialized successfully',
      paymentUrl: paymentResult.paymentUrl,
      reference: paymentResult.reference,
      data: paymentResult.data,
    });
  } catch (error) {
    console.error('Initialize payment error:', error);
    res.status(500).json({ error: 'Failed to initialize payment' });
  }
};

// Process mobile money payment
const processMobileMoneyPayment = async (req, res) => {
  try {
    const { orderId, phoneNumber, provider } = req.body;
    const customerId = req.user.id;

    // Validate provider
    if (!['MTN', 'ORANGE'].includes(provider)) {
      return res.status(400).json({ error: 'Invalid mobile money provider' });
    }

    // Get order details
    const order = await prisma.order.findFirst({
      where: {
        id: orderId,
        customerId,
      },
    });

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    if (order.paymentStatus === 'COMPLETED') {
      return res.status(400).json({ error: 'Order already paid' });
    }

    // Process mobile money payment
    const paymentResult = await paymentService.processMobileMoneyPayment({
      orderId: order.id,
      amount: order.totalAmount,
      phoneNumber,
      provider,
    });

    if (!paymentResult.success) {
      return res.status(400).json({ error: paymentResult.error });
    }

    // Update order payment method
    await prisma.order.update({
      where: { id: orderId },
      data: { paymentMethod: 'MOBILE_MONEY' },
    });

    res.json({
      message: 'Mobile money payment initiated',
      reference: paymentResult.reference,
      status: paymentResult.status,
      data: paymentResult.data,
    });
  } catch (error) {
    console.error('Mobile money payment error:', error);
    res.status(500).json({ error: 'Failed to process mobile money payment' });
  }
};

// Verify payment status
const verifyPayment = async (req, res) => {
  try {
    const { reference } = req.params;

    const verificationResult = await paymentService.verifyPayment(reference);

    if (!verificationResult.success) {
      return res.status(400).json({ error: verificationResult.error });
    }

    res.json({
      message: 'Payment verification successful',
      status: verificationResult.status,
      data: verificationResult.data,
    });
  } catch (error) {
    console.error('Verify payment error:', error);
    res.status(500).json({ error: 'Failed to verify payment' });
  }
};

// Payment callback handler (webhook from Nkwa Pay)
const handlePaymentCallback = async (req, res) => {
  try {
    const callbackData = req.body;

    console.log('Payment callback received:', callbackData);

    const result = await paymentService.handlePaymentCallback(callbackData);

    if (!result.success) {
      return res.status(400).json({ error: result.error });
    }

    res.json({
      message: 'Payment callback processed successfully',
      paymentStatus: result.paymentStatus,
      orderStatus: result.orderStatus,
    });
  } catch (error) {
    console.error('Payment callback error:', error);
    res.status(500).json({ error: 'Failed to process payment callback' });
  }
};

// Get payment history for an order
const getPaymentHistory = async (req, res) => {
  try {
    const { orderId } = req.params;
    const customerId = req.user.id;

    // Verify order belongs to customer (or admin)
    if (req.user.role !== 'ADMIN') {
      const order = await prisma.order.findFirst({
        where: {
          id: orderId,
          customerId,
        },
      });

      if (!order) {
        return res.status(404).json({ error: 'Order not found' });
      }
    }

    const payments = await paymentService.getPaymentHistory(orderId);

    res.json({ payments });
  } catch (error) {
    console.error('Get payment history error:', error);
    res.status(500).json({ error: 'Failed to fetch payment history' });
  }
};

// Request refund (admin only)
const requestRefund = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { amount, reason } = req.body;

    // Get order and payment details
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        payments: {
          where: { status: 'COMPLETED' },
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    });

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    if (order.payments.length === 0) {
      return res.status(400).json({ error: 'No completed payment found for this order' });
    }

    const payment = order.payments[0];
    const refundAmount = amount || payment.amount;

    // Process refund with Nkwa Pay
    const refundResult = await paymentService.refundPayment(
      payment.reference,
      refundAmount
    );

    if (!refundResult.success) {
      return res.status(400).json({ error: refundResult.error });
    }

    // Update payment status
    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: 'REFUNDED',
        notes: reason || 'Refund processed',
      },
    });

    // Update order payment status
    await prisma.order.update({
      where: { id: orderId },
      data: { paymentStatus: 'REFUNDED' },
    });

    // Create notification
    await prisma.notification.create({
      data: {
        userId: order.customerId,
        title: 'Refund Processed',
        message: `A refund of ${refundAmount} FCFA has been processed for order ${order.orderNumber}.`,
      },
    });

    res.json({
      message: 'Refund processed successfully',
      refund: refundResult.data,
    });
  } catch (error) {
    console.error('Request refund error:', error);
    res.status(500).json({ error: 'Failed to process refund' });
  }
};

module.exports = {
  initializePayment,
  processMobileMoneyPayment,
  verifyPayment,
  handlePaymentCallback,
  getPaymentHistory,
  requestRefund,
};
