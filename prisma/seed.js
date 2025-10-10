const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('Starting database seeding...');

  // Create Admin User
  const adminPassword = await bcrypt.hash('Admin@123', 10);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@gasdelivery.cm' },
    update: {},
    create: {
      email: 'admin@gasdelivery.cm',
      password: adminPassword,
      firstName: 'System',
      lastName: 'Administrator',
      phone: '+237600000000',
      role: 'ADMIN',
    },
  });
  console.log('✓ Admin user created');

  // Create Sample Supplier
  const supplierPassword = await bcrypt.hash('Supplier@123', 10);
  const supplier = await prisma.user.upsert({
    where: { email: 'supplier@gasdelivery.cm' },
    update: {},
    create: {
      email: 'supplier@gasdelivery.cm',
      password: supplierPassword,
      firstName: 'Gas',
      lastName: 'Supplier',
      phone: '+237611111111',
      role: 'SUPPLIER',
    },
  });
  console.log('✓ Supplier user created');

  // Create Sample Delivery Agent
  const agentPassword = await bcrypt.hash('Agent@123', 10);
  const agent = await prisma.user.upsert({
    where: { email: 'agent@gasdelivery.cm' },
    update: {},
    create: {
      email: 'agent@gasdelivery.cm',
      password: agentPassword,
      firstName: 'Delivery',
      lastName: 'Agent',
      phone: '+237622222222',
      role: 'DELIVERY_AGENT',
    },
  });
  console.log('✓ Delivery agent created');

  // Create Sample Customer
  const customerPassword = await bcrypt.hash('Customer@123', 10);
  const customer = await prisma.user.upsert({
    where: { email: 'customer@gasdelivery.cm' },
    update: {},
    create: {
      email: 'customer@gasdelivery.cm',
      password: customerPassword,
      firstName: 'John',
      lastName: 'Doe',
      phone: '+237633333333',
      role: 'CUSTOMER',
    },
  });
  console.log('✓ Customer user created');

  // Create Products - Full Gas Bottles (Multiple Brands)
  
  // TRADEX Brand
  const tradex6kg = await prisma.product.upsert({
    where: { id: 'tradex-full-6kg' },
    update: {},
    create: {
      id: 'tradex-full-6kg',
      name: 'TRADEX Full Gas Bottle 6kg',
      brand: 'TRADEX',
      type: 'FULL_BOTTLE',
      size: '6kg',
      price: 13500,
      description: 'TRADEX 6kg gas bottle with gas inside - Premium quality',
      imageUrl: '/images/products/tradex-6kg.jpg',
    },
  });

  const tradex13kg = await prisma.product.upsert({
    where: { id: 'tradex-full-13kg' },
    update: {},
    create: {
      id: 'tradex-full-13kg',
      name: 'TRADEX Full Gas Bottle 13kg',
      brand: 'TRADEX',
      type: 'FULL_BOTTLE',
      size: '13kg',
      price: 24500,
      description: 'TRADEX 13kg gas bottle with gas inside - Premium quality',
      imageUrl: '/images/products/tradex-13kg.jpg',
    },
  });

  const tradex35kg = await prisma.product.upsert({
    where: { id: 'tradex-full-35kg' },
    update: {},
    create: {
      id: 'tradex-full-35kg',
      name: 'TRADEX Full Gas Bottle 35kg',
      brand: 'TRADEX',
      type: 'FULL_BOTTLE',
      size: '35kg',
      price: 63500,
      description: 'TRADEX 35kg gas bottle with gas inside - Premium quality',
      imageUrl: '/images/products/tradex-35kg.jpg',
    },
  });

  // TOTAL Brand
  const total6kg = await prisma.product.upsert({
    where: { id: 'total-full-6kg' },
    update: {},
    create: {
      id: 'total-full-6kg',
      name: 'TOTAL Full Gas Bottle 6kg',
      brand: 'TOTAL',
      type: 'FULL_BOTTLE',
      size: '6kg',
      price: 13500,
      description: 'TOTAL 6kg gas bottle with gas inside - Trusted brand',
      imageUrl: '/images/products/total-6kg.jpg',
    },
  });

  const total13kg = await prisma.product.upsert({
    where: { id: 'total-full-13kg' },
    update: {},
    create: {
      id: 'total-full-13kg',
      name: 'TOTAL Full Gas Bottle 13kg',
      brand: 'TOTAL',
      type: 'FULL_BOTTLE',
      size: '13kg',
      price: 24500,
      description: 'TOTAL 13kg gas bottle with gas inside - Trusted brand',
      imageUrl: '/images/products/total-13kg.jpg',
    },
  });

  // OILIBYA Brand
  const oilibya6kg = await prisma.product.upsert({
    where: { id: 'oilibya-full-6kg' },
    update: {},
    create: {
      id: 'oilibya-full-6kg',
      name: 'OILIBYA Full Gas Bottle 6kg',
      brand: 'OILIBYA',
      type: 'FULL_BOTTLE',
      size: '6kg',
      price: 13500,
      description: 'OILIBYA 6kg gas bottle with gas inside - Quality assured',
      imageUrl: '/images/products/oilibya-6kg.jpg',
    },
  });

  const oilibya13kg = await prisma.product.upsert({
    where: { id: 'oilibya-full-13kg' },
    update: {},
    create: {
      id: 'oilibya-full-13kg',
      name: 'OILIBYA Full Gas Bottle 13kg',
      brand: 'OILIBYA',
      type: 'FULL_BOTTLE',
      size: '13kg',
      price: 24500,
      description: 'OILIBYA 13kg gas bottle with gas inside - Quality assured',
      imageUrl: '/images/products/oilibya-13kg.jpg',
    },
  });

  // CAMGAZ Brand
  const camgaz6kg = await prisma.product.upsert({
    where: { id: 'camgaz-full-6kg' },
    update: {},
    create: {
      id: 'camgaz-full-6kg',
      name: 'CAMGAZ Full Gas Bottle 6kg',
      brand: 'CAMGAZ',
      type: 'FULL_BOTTLE',
      size: '6kg',
      price: 13500,
      description: 'CAMGAZ 6kg gas bottle with gas inside - Local trusted brand',
      imageUrl: '/images/products/camgaz-6kg.jpg',
    },
  });

  const camgaz13kg = await prisma.product.upsert({
    where: { id: 'camgaz-full-13kg' },
    update: {},
    create: {
      id: 'camgaz-full-13kg',
      name: 'CAMGAZ Full Gas Bottle 13kg',
      brand: 'CAMGAZ',
      type: 'FULL_BOTTLE',
      size: '13kg',
      price: 24500,
      description: 'CAMGAZ 13kg gas bottle with gas inside - Local trusted brand',
      imageUrl: '/images/products/camgaz-13kg.jpg',
    },
  });

  // SCTM Brand
  const sctm6kg = await prisma.product.upsert({
    where: { id: 'sctm-full-6kg' },
    update: {},
    create: {
      id: 'sctm-full-6kg',
      name: 'SCTM Full Gas Bottle 6kg',
      brand: 'SCTM',
      type: 'FULL_BOTTLE',
      size: '6kg',
      price: 13500,
      description: 'SCTM 6kg gas bottle with gas inside - Reliable choice',
      imageUrl: '/images/products/sctm-6kg.jpg',
    },
  });

  const sctm13kg = await prisma.product.upsert({
    where: { id: 'sctm-full-13kg' },
    update: {},
    create: {
      id: 'sctm-full-13kg',
      name: 'SCTM Full Gas Bottle 13kg',
      brand: 'SCTM',
      type: 'FULL_BOTTLE',
      size: '13kg',
      price: 24500,
      description: 'SCTM 13kg gas bottle with gas inside - Reliable choice',
      imageUrl: '/images/products/sctm-13kg.jpg',
    },
  });

  console.log('✓ Full gas bottle products created (Multiple brands)');

  // Create Products - Empty Bottle Exchange (Brand Agnostic)
  const exchange6kg = await prisma.product.upsert({
    where: { id: 'exchange-6kg' },
    update: {},
    create: {
      id: 'exchange-6kg',
      name: 'Gas Bottle Exchange 6kg',
      brand: 'UNIVERSAL',
      type: 'EMPTY_BOTTLE_EXCHANGE',
      size: '6kg',
      price: 3500,
      description: 'Exchange empty 6kg bottle for full one (any brand)',
      imageUrl: '/images/products/exchange-6kg.jpg',
    },
  });

  const exchange12kg = await prisma.product.upsert({
    where: { id: 'exchange-12kg' },
    update: {},
    create: {
      id: 'exchange-12kg',
      name: 'Gas Bottle Exchange 12kg',
      brand: 'UNIVERSAL',
      type: 'EMPTY_BOTTLE_EXCHANGE',
      size: '12kg',
      price: 6500,
      description: 'Exchange empty 12kg bottle for full one (any brand)',
      imageUrl: '/images/products/exchange-12kg.jpg',
    },
  });

  const exchange15kg = await prisma.product.upsert({
    where: { id: 'exchange-15kg' },
    update: {},
    create: {
      id: 'exchange-15kg',
      name: 'Gas Bottle Exchange 15kg',
      brand: 'UNIVERSAL',
      type: 'EMPTY_BOTTLE_EXCHANGE',
      size: '15kg',
      price: 7800,
      description: 'Exchange empty 15kg bottle for full one (any brand)',
      imageUrl: '/images/products/exchange-15kg.jpg',
    },
  });

  const exchange38kg = await prisma.product.upsert({
    where: { id: 'exchange-38kg' },
    update: {},
    create: {
      id: 'exchange-38kg',
      name: 'Gas Bottle Exchange 38kg',
      brand: 'UNIVERSAL',
      type: 'EMPTY_BOTTLE_EXCHANGE',
      size: '38kg',
      price: 19700,
      description: 'Exchange empty 38kg bottle for full one (any brand)',
      imageUrl: '/images/products/exchange-38kg.jpg',
    },
  });

  console.log('✓ Exchange bottle products created');

  // Create Inventory for Supplier
  await prisma.inventory.createMany({
    data: [
      // TRADEX Brand
      { supplierId: supplier.id, productId: tradex6kg.id, quantity: 50 },
      { supplierId: supplier.id, productId: tradex13kg.id, quantity: 40 },
      { supplierId: supplier.id, productId: tradex35kg.id, quantity: 20 },
      // TOTAL Brand
      { supplierId: supplier.id, productId: total6kg.id, quantity: 45 },
      { supplierId: supplier.id, productId: total13kg.id, quantity: 35 },
      // OILIBYA Brand
      { supplierId: supplier.id, productId: oilibya6kg.id, quantity: 40 },
      { supplierId: supplier.id, productId: oilibya13kg.id, quantity: 30 },
      // CAMGAZ Brand
      { supplierId: supplier.id, productId: camgaz6kg.id, quantity: 55 },
      { supplierId: supplier.id, productId: camgaz13kg.id, quantity: 45 },
      // SCTM Brand
      { supplierId: supplier.id, productId: sctm6kg.id, quantity: 35 },
      { supplierId: supplier.id, productId: sctm13kg.id, quantity: 25 },
      // Exchange bottles
      { supplierId: supplier.id, productId: exchange6kg.id, quantity: 100 },
      { supplierId: supplier.id, productId: exchange12kg.id, quantity: 80 },
      { supplierId: supplier.id, productId: exchange15kg.id, quantity: 60 },
      { supplierId: supplier.id, productId: exchange38kg.id, quantity: 30 },
    ],
    skipDuplicates: true,
  });
  console.log('✓ Inventory created for supplier');

  // Create Sample Address for Customer
  await prisma.address.create({
    data: {
      userId: customer.id,
      label: 'Home',
      street: 'Rue de la Réunification',
      city: 'Douala',
      region: 'Littoral',
      postalCode: '2035',
      landmark: 'Near Akwa Palace',
      phone: '+237633333333',
      isDefault: true,
    },
  });
  console.log('✓ Sample address created');

  console.log('\n✅ Database seeding completed successfully!');
  console.log('\n📝 Default Credentials:');
  console.log('Admin: admin@gasdelivery.cm / Admin@123');
  console.log('Supplier: supplier@gasdelivery.cm / Supplier@123');
  console.log('Agent: agent@gasdelivery.cm / Agent@123');
  console.log('Customer: customer@gasdelivery.cm / Customer@123');
}

main()
  .catch((e) => {
    console.error('Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
