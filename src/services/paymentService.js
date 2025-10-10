const nkwaPayClient = require('../config/nkwapay');
const prisma = require('../config/database');

/**
 * Initialize a payment with Nkwa Pay
 * @param {Object} paymentData - Payment details
 * @returns {Promise<Object>} Payment initialization response
 */
const initializePayment = async (paymentData) => {
  try {
    const { orderId, amount, customerPhone, customerEmail, customerName } = paymentData;

    const response = await nkwaPayClient.post('/payments/initialize', {
      amount: amount,
      currency: 'XAF', // Central African CFA franc
      customer: {
        phone: customerPhone,
        email: customerEmail,
        name: customerName,
      },
      reference: `ORDER-${orderId}`,
      callback_url: `${process.env.APP_URL || 'http://localhost:3000'}/api/payments/callback`,
      return_url: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/orders/${orderId}`,
      description: `Payment for gas bottle order ${orderId}`,
    });

    return {
      success: true,
      data: response.data,
      paymentUrl: response.data.payment_url,
      reference: response.data.reference,
    };
  } catch (error) {
    console.error('Initialize payment error:', error.response?.data || error.message);
    return {
      success: false,
      error: error.response?.data?.message || 'Failed to initialize payment',
    };
  }
};

/**
 * Verify payment status with Nkwa Pay
 * @param {string} reference - Payment reference
 * @returns {Promise<Object>} Payment verification response
 */
const verifyPayment = async (reference) => {
  try {
    const response = await nkwaPayClient.get(`/payments/verify/${reference}`);

    return {
      success: true,
      status: response.data.status,
      data: response.data,
    };
  } catch (error) {
    console.error('Verify payment error:', error.response?.data || error.message);
    return {
      success: false,
      error: error.response?.data?.message || 'Failed to verify payment',
    };
  }
};

/**
 * Process Mobile Money payment
 * @param {Object} paymentData - Mobile money payment details
 * @returns {Promise<Object>} Payment response
 */
const processMobileMoneyPayment = async (paymentData) => {
  try {
    const { orderId, amount, phoneNumber, provider } = paymentData;

    const response = await nkwaPayClient.post('/payments/mobile-money', {
      amount: amount,
      currency: 'XAF',
      phone: phoneNumber,
      provider: provider, // 'MTN' or 'ORANGE'
      reference: `ORDER-${orderId}`,
      description: `Payment for gas bottle order ${orderId}`,
    });

    return {
      success: true,
      data: response.data,
      reference: response.data.reference,
      status: response.data.status,
    };
  } catch (error) {
    console.error('Mobile money payment error:', error.response?.data || error.message);
    return {
      success: false,
      error: error.response?.data?.message || 'Failed to process mobile money payment',
    };
  }
};

/**
 * Handle payment callback from Nkwa Pay
 * @param {Object} callbackData - Callback data from Nkwa Pay
 * @returns {Promise<Object>} Processing result
 */
const handlePaymentCallback = async (callbackData) => {
  try {
    const { reference, status, amount, transaction_id } = callbackData;

    // Extract order ID from reference
    const orderId = reference.replace('ORDER-', '');

    // Find the order
    const order = await prisma.order.findUnique({
      where: { id: orderId },
    });

    if (!order) {
      throw new Error('Order not found');
    }

    // Update payment status based on callback
    let paymentStatus = 'PENDING';
    let orderStatus = order.status;

    if (status === 'success' || status === 'completed') {
      paymentStatus = 'COMPLETED';
      if (order.status === 'PENDING') {
        orderStatus = 'CONFIRMED';
      }
    } else if (status === 'failed') {
      paymentStatus = 'FAILED';
    }

    // Update order and create payment record
    await prisma.$transaction(async (tx) => {
      // Update order payment status
      await tx.order.update({
        where: { id: orderId },
        data: {
          paymentStatus,
          status: orderStatus,
        },
      });

      // Create or update payment record
      await tx.payment.upsert({
        where: {
          orderId_transactionId: {
            orderId,
            transactionId: transaction_id || reference,
          },
        },
        update: {
          status: paymentStatus,
          amount: parseInt(amount),
        },
        create: {
          orderId,
          amount: parseInt(amount),
          method: order.paymentMethod,
          status: paymentStatus,
          transactionId: transaction_id || reference,
          reference,
        },
      });

      // Create notification for customer
      await tx.notification.create({
        data: {
          userId: order.customerId,
          title: paymentStatus === 'COMPLETED' ? 'Payment Successful' : 'Payment Failed',
          message: paymentStatus === 'COMPLETED'
            ? `Your payment of ${amount} FCFA for order ${order.orderNumber} was successful.`
            : `Your payment for order ${order.orderNumber} failed. Please try again.`,
        },
      });
    });

    return {
      success: true,
      paymentStatus,
      orderStatus,
    };
  } catch (error) {
    console.error('Handle payment callback error:', error);
    return {
      success: false,
      error: error.message || 'Failed to process payment callback',
    };
  }
};

/**
 * Get payment history for an order
 * @param {string} orderId - Order ID
 * @returns {Promise<Array>} Payment history
 */
const getPaymentHistory = async (orderId) => {
  try {
    const payments = await prisma.payment.findMany({
      where: { orderId },
      orderBy: { createdAt: 'desc' },
    });

    return payments;
  } catch (error) {
    console.error('Get payment history error:', error);
    throw error;
  }
};

/**
 * Refund a payment
 * @param {string} reference - Payment reference
 * @param {number} amount - Refund amount
 * @returns {Promise<Object>} Refund response
 */
const refundPayment = async (reference, amount) => {
  try {
    const response = await nkwaPayClient.post('/payments/refund', {
      reference,
      amount,
      reason: 'Order cancellation',
    });

    return {
      success: true,
      data: response.data,
    };
  } catch (error) {
    console.error('Refund payment error:', error.response?.data || error.message);
    return {
      success: false,
      error: error.response?.data?.message || 'Failed to process refund',
    };
  }
};

module.exports = {
  initializePayment,
  verifyPayment,
  processMobileMoneyPayment,
  handlePaymentCallback,
  getPaymentHistory,
  refundPayment,
};
