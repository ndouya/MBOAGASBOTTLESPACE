const prisma = require('../config/database');

// Create review for delivered order
const createReview = async (req, res) => {
  try {
    const { orderId, rating, comment } = req.body;
    const customerId = req.user.id;

    // Verify order belongs to customer and is delivered
    const order = await prisma.order.findFirst({
      where: {
        id: orderId,
        customerId,
        status: 'DELIVERED',
      },
    });

    if (!order) {
      return res.status(404).json({ error: 'Order not found or not delivered' });
    }

    // Check if review already exists
    const existingReview = await prisma.review.findUnique({
      where: { orderId },
    });

    if (existingReview) {
      return res.status(400).json({ error: 'Review already exists for this order' });
    }

    // Create review
    const review = await prisma.review.create({
      data: {
        orderId,
        customerId,
        rating,
        comment,
      },
      include: {
        customer: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    res.status(201).json({
      message: 'Review created successfully',
      review,
    });
  } catch (error) {
    console.error('Create review error:', error);
    res.status(500).json({ error: 'Failed to create review' });
  }
};

// Get reviews for supplier
const getSupplierReviews = async (req, res) => {
  try {
    const supplierId = req.user.id;

    const reviews = await prisma.review.findMany({
      where: {
        order: {
          supplierId,
        },
      },
      include: {
        customer: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
        order: {
          select: {
            orderNumber: true,
            createdAt: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Calculate average rating
    const avgRating = reviews.length > 0
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
      : 0;

    res.json({
      reviews,
      statistics: {
        totalReviews: reviews.length,
        averageRating: avgRating.toFixed(1),
        ratingDistribution: {
          5: reviews.filter(r => r.rating === 5).length,
          4: reviews.filter(r => r.rating === 4).length,
          3: reviews.filter(r => r.rating === 3).length,
          2: reviews.filter(r => r.rating === 2).length,
          1: reviews.filter(r => r.rating === 1).length,
        },
      },
    });
  } catch (error) {
    console.error('Get supplier reviews error:', error);
    res.status(500).json({ error: 'Failed to fetch reviews' });
  }
};

// Get customer's reviews
const getCustomerReviews = async (req, res) => {
  try {
    const customerId = req.user.id;

    const reviews = await prisma.review.findMany({
      where: { customerId },
      include: {
        order: {
          select: {
            orderNumber: true,
            supplier: {
              select: {
                firstName: true,
                lastName: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ reviews });
  } catch (error) {
    console.error('Get customer reviews error:', error);
    res.status(500).json({ error: 'Failed to fetch reviews' });
  }
};

module.exports = {
  createReview,
  getSupplierReviews,
  getCustomerReviews,
};
