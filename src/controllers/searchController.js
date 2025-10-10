const prisma = require('../config/database');

// Advanced product search
const searchProducts = async (req, res) => {
  try {
    const { query, brand, type, minPrice, maxPrice, size } = req.query;

    const products = await prisma.product.findMany({
      where: {
        isActive: true,
        ...(query && {
          OR: [
            { name: { contains: query } },
            { description: { contains: query } },
            { brand: { contains: query } },
          ],
        }),
        ...(brand && { brand }),
        ...(type && { type }),
        ...(size && { size }),
        ...(minPrice && { price: { gte: parseInt(minPrice) } }),
        ...(maxPrice && { price: { lte: parseInt(maxPrice) } }),
      },
      orderBy: [{ brand: 'asc' }, { price: 'asc' }],
    });

    res.json({
      results: products,
      count: products.length,
      filters: {
        brands: [...new Set(products.map(p => p.brand))],
        sizes: [...new Set(products.map(p => p.size))],
        priceRange: {
          min: Math.min(...products.map(p => p.price)),
          max: Math.max(...products.map(p => p.price)),
        },
      },
    });
  } catch (error) {
    console.error('Search products error:', error);
    res.status(500).json({ error: 'Failed to search products' });
  }
};

// Get popular products
const getPopularProducts = async (req, res) => {
  try {
    const popularProducts = await prisma.orderItem.groupBy({
      by: ['productId'],
      _sum: {
        quantity: true,
      },
      orderBy: {
        _sum: {
          quantity: 'desc',
        },
      },
      take: 10,
    });

    const productIds = popularProducts.map(p => p.productId);
    const products = await prisma.product.findMany({
      where: {
        id: { in: productIds },
        isActive: true,
      },
    });

    const productsWithStats = products.map(product => {
      const stats = popularProducts.find(p => p.productId === product.id);
      return {
        ...product,
        totalOrdered: stats._sum.quantity,
      };
    });

    res.json({ popularProducts: productsWithStats });
  } catch (error) {
    console.error('Get popular products error:', error);
    res.status(500).json({ error: 'Failed to fetch popular products' });
  }
};

// Get product recommendations
const getRecommendations = async (req, res) => {
  try {
    const customerId = req.user.id;

    // Get customer's order history
    const customerOrders = await prisma.order.findMany({
      where: { customerId },
      include: {
        orderItems: {
          include: {
            product: true,
          },
        },
      },
      take: 5,
      orderBy: { createdAt: 'desc' },
    });

    // Extract brands and sizes customer prefers
    const preferredBrands = new Set();
    const preferredSizes = new Set();

    customerOrders.forEach(order => {
      order.orderItems.forEach(item => {
        preferredBrands.add(item.product.brand);
        preferredSizes.add(item.product.size);
      });
    });

    // Get recommendations based on preferences
    const recommendations = await prisma.product.findMany({
      where: {
        isActive: true,
        OR: [
          { brand: { in: Array.from(preferredBrands) } },
          { size: { in: Array.from(preferredSizes) } },
        ],
      },
      take: 10,
    });

    res.json({
      recommendations,
      basedOn: {
        brands: Array.from(preferredBrands),
        sizes: Array.from(preferredSizes),
      },
    });
  } catch (error) {
    console.error('Get recommendations error:', error);
    res.status(500).json({ error: 'Failed to fetch recommendations' });
  }
};

module.exports = {
  searchProducts,
  getPopularProducts,
  getRecommendations,
};
