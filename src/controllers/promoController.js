const prisma = require('../config/database');

// Create promo code (Admin only)
const createPromoCode = async (req, res) => {
  try {
    const { code, discountType, discountValue, minOrderAmount, maxDiscount, validFrom, validUntil, usageLimit } = req.body;

    // Check if code already exists
    const existingCode = await prisma.promoCode.findUnique({
      where: { code: code.toUpperCase() },
    });

    if (existingCode) {
      return res.status(400).json({ error: 'Promo code already exists' });
    }

    const promoCode = await prisma.promoCode.create({
      data: {
        code: code.toUpperCase(),
        discountType,
        discountValue,
        minOrderAmount: minOrderAmount || 0,
        maxDiscount: maxDiscount || null,
        validFrom: validFrom ? new Date(validFrom) : new Date(),
        validUntil: validUntil ? new Date(validUntil) : null,
        usageLimit: usageLimit || null,
      },
    });

    res.status(201).json({
      message: 'Promo code created successfully',
      promoCode,
    });
  } catch (error) {
    console.error('Create promo code error:', error);
    res.status(500).json({ error: 'Failed to create promo code' });
  }
};

// Validate promo code
const validatePromoCode = async (req, res) => {
  try {
    const { code, orderAmount } = req.body;
    const customerId = req.user.id;

    const promoCode = await prisma.promoCode.findUnique({
      where: { code: code.toUpperCase() },
    });

    if (!promoCode) {
      return res.status(404).json({ error: 'Invalid promo code' });
    }

    if (!promoCode.isActive) {
      return res.status(400).json({ error: 'Promo code is inactive' });
    }

    // Check validity period
    const now = new Date();
    if (promoCode.validFrom && now < promoCode.validFrom) {
      return res.status(400).json({ error: 'Promo code not yet valid' });
    }

    if (promoCode.validUntil && now > promoCode.validUntil) {
      return res.status(400).json({ error: 'Promo code has expired' });
    }

    // Check minimum order amount
    if (orderAmount < promoCode.minOrderAmount) {
      return res.status(400).json({
        error: `Minimum order amount is ${promoCode.minOrderAmount} FCFA`,
      });
    }

    // Check usage limit
    if (promoCode.usageLimit && promoCode.usedCount >= promoCode.usageLimit) {
      return res.status(400).json({ error: 'Promo code usage limit reached' });
    }

    // Check if customer already used this code
    const customerUsage = await prisma.promoCodeUsage.findFirst({
      where: {
        promoCodeId: promoCode.id,
        customerId,
      },
    });

    if (customerUsage) {
      return res.status(400).json({ error: 'You have already used this promo code' });
    }

    // Calculate discount
    let discountAmount = 0;
    if (promoCode.discountType === 'PERCENTAGE') {
      discountAmount = (orderAmount * promoCode.discountValue) / 100;
      if (promoCode.maxDiscount && discountAmount > promoCode.maxDiscount) {
        discountAmount = promoCode.maxDiscount;
      }
    } else {
      discountAmount = promoCode.discountValue;
    }

    const finalAmount = orderAmount - discountAmount;

    res.json({
      valid: true,
      promoCode: {
        code: promoCode.code,
        discountType: promoCode.discountType,
        discountValue: promoCode.discountValue,
      },
      discount: {
        amount: discountAmount,
        originalAmount: orderAmount,
        finalAmount: finalAmount,
      },
    });
  } catch (error) {
    console.error('Validate promo code error:', error);
    res.status(500).json({ error: 'Failed to validate promo code' });
  }
};

// Apply promo code to order
const applyPromoCode = async (req, res) => {
  try {
    const { orderId, code } = req.body;
    const customerId = req.user.id;

    // Get order
    const order = await prisma.order.findFirst({
      where: {
        id: orderId,
        customerId,
        status: 'PENDING',
      },
    });

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    // Validate promo code
    const promoCode = await prisma.promoCode.findUnique({
      where: { code: code.toUpperCase() },
    });

    if (!promoCode || !promoCode.isActive) {
      return res.status(400).json({ error: 'Invalid promo code' });
    }

    // Calculate discount
    let discountAmount = 0;
    if (promoCode.discountType === 'PERCENTAGE') {
      discountAmount = (order.totalAmount * promoCode.discountValue) / 100;
      if (promoCode.maxDiscount && discountAmount > promoCode.maxDiscount) {
        discountAmount = promoCode.maxDiscount;
      }
    } else {
      discountAmount = promoCode.discountValue;
    }

    const finalAmount = order.totalAmount - discountAmount;

    // Update order and record usage
    await prisma.$transaction(async (tx) => {
      // Update order
      await tx.order.update({
        where: { id: orderId },
        data: {
          totalAmount: finalAmount,
          notes: `${order.notes || ''}\nPromo code ${code} applied. Discount: ${discountAmount} FCFA`,
        },
      });

      // Record promo code usage
      await tx.promoCodeUsage.create({
        data: {
          promoCodeId: promoCode.id,
          customerId,
          orderId,
          discountAmount,
        },
      });

      // Increment usage count
      await tx.promoCode.update({
        where: { id: promoCode.id },
        data: {
          usedCount: {
            increment: 1,
          },
        },
      });
    });

    res.json({
      message: 'Promo code applied successfully',
      discount: discountAmount,
      finalAmount,
    });
  } catch (error) {
    console.error('Apply promo code error:', error);
    res.status(500).json({ error: 'Failed to apply promo code' });
  }
};

// Get all promo codes (Admin)
const getAllPromoCodes = async (req, res) => {
  try {
    const promoCodes = await prisma.promoCode.findMany({
      orderBy: { createdAt: 'desc' },
    });

    res.json({ promoCodes });
  } catch (error) {
    console.error('Get promo codes error:', error);
    res.status(500).json({ error: 'Failed to fetch promo codes' });
  }
};

// Get active promo codes (Customer)
const getActivePromoCodes = async (req, res) => {
  try {
    const now = new Date();

    const promoCodes = await prisma.promoCode.findMany({
      where: {
        isActive: true,
        OR: [
          { validFrom: null },
          { validFrom: { lte: now } },
        ],
        OR: [
          { validUntil: null },
          { validUntil: { gte: now } },
        ],
      },
      select: {
        code: true,
        discountType: true,
        discountValue: true,
        minOrderAmount: true,
        maxDiscount: true,
        validUntil: true,
      },
    });

    res.json({ promoCodes });
  } catch (error) {
    console.error('Get active promo codes error:', error);
    res.status(500).json({ error: 'Failed to fetch promo codes' });
  }
};

// Deactivate promo code (Admin)
const deactivatePromoCode = async (req, res) => {
  try {
    const { id } = req.params;

    const promoCode = await prisma.promoCode.update({
      where: { id },
      data: { isActive: false },
    });

    res.json({
      message: 'Promo code deactivated successfully',
      promoCode,
    });
  } catch (error) {
    console.error('Deactivate promo code error:', error);
    res.status(500).json({ error: 'Failed to deactivate promo code' });
  }
};

module.exports = {
  createPromoCode,
  validatePromoCode,
  applyPromoCode,
  getAllPromoCodes,
  getActivePromoCodes,
  deactivatePromoCode,
};
