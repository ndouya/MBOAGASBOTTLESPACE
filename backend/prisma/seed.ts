import { PrismaClient, UserRole } from '@prisma/client'
import * as bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

// Hash password for all users
const DEFAULT_PASSWORD = 'mboagasespace'
let hashedPassword: string

async function main() {
  console.log('🚀 Seeding Mboagasbottlespace database...')
  
  // Hash password once for all users
  console.log('🔐 Hashing default password...')
  hashedPassword = await bcrypt.hash(DEFAULT_PASSWORD, 10)
  console.log('✅ Password hashed successfully')

  // Create Cameroon Gas Brands
  const brands = [
    {
      name: 'TRADEX',
      logo: '/brands/tradex.jpg',
      description: 'TRADEX by Total Cameroun - Leading gas supplier in Cameroon with nationwide coverage'
    },
    {
      name: 'TOTAL GAS',
      logo: '/brands/totalgas.jpg',
      description: 'Total Gas Cameroon - Premium quality gas for all your needs'
    },
    {
      name: 'SCTM',
      logo: '/brands/sctm.jpg',
      description: 'Société Camerounaise de Transformation des Métaux - Premium quality gas bottles'
    },
    {
      name: 'BOCOM GAS',
      logo: '/brands/bocom.jpg',
      description: 'Bocom Gas - Reliable domestic gas solutions across Cameroon'
    }
  ]

  console.log('📦 Creating brands...')
  const createdBrands: { [key: string]: string } = {}
  
  for (const brandData of brands) {
    const existingBrand = await prisma.brand.findFirst({
      where: { name: brandData.name }
    })
    
    if (!existingBrand) {
      const brand = await prisma.brand.create({
        data: brandData
      })
      createdBrands[brandData.name] = brand.id
      console.log(`✅ Created brand: ${brandData.name}`)
    } else {
      createdBrands[brandData.name] = existingBrand.id
      console.log(`ℹ️  Brand already exists: ${brandData.name}`)
    }
  }

  // Create comprehensive gas bottle products for all brands and sizes
  const sizes = [
    { 
      kg: 6, 
      priceFull: 13500, 
      priceEmpty: 3500, 
      description: 'Perfect for small households and occasional cooking use. Compact and easy to handle.'
    },
    { 
      kg: 12, 
      priceFull: 23000, 
      priceEmpty: 6500, 
      description: 'Standard family size. Most popular choice for regular household cooking needs.'
    },
    { 
      kg: 15, 
      priceFull: 27500, 
      priceEmpty: 7800, 
      description: 'Medium-large capacity for larger households with frequent cooking.'
    },
    { 
      kg: 38, 
      priceFull: 68500, 
      priceEmpty: 19700, 
      description: 'Large commercial bottle. Ideal for restaurants, hotels, and heavy usage.'
    }
  ]

  console.log('🔥 Creating gas bottle products...')
  let productCount = 0

  for (const [brandName, brandId] of Object.entries(createdBrands)) {
    // Get the brand data to use its logo as product image
    const brandData = brands.find(b => b.name === brandName)
    
    for (const size of sizes) {
      const productName = `${brandName} ${size.kg}kg Gas Bottle`
      
      const existingProduct = await prisma.product.findFirst({
        where: { 
          name: productName,
          brandId: brandId
        }
      })
      
      if (!existingProduct) {
        await prisma.product.create({
          data: {
            brandId: brandId,
            name: productName,
            size: size.kg,
            type: 'FULL_BOTTLE',
            priceFull: size.priceFull,
            priceEmpty: size.priceEmpty,
            description: size.description,
            image: brandData?.logo || '/brands/default.jpg' // Use brand logo as product image
          }
        })
        productCount++
        console.log(`✅ Created: ${productName}`)
      }
    }
  }

  console.log(`✅ Total products created: ${productCount}`)

  // Create sample users
  console.log('👥 Creating sample users...')
  const users = [
    // Clients
    {
      email: 'client@mboagas.cm',
      password: hashedPassword,
      name: 'Jean Mballa',
      phone: '+237 6 70 12 34 56',
      role: UserRole.CLIENT,
      address: 'Quartier Bonamoussadi, Douala',
      city: 'Douala',
      latitude: 4.0511,
      longitude: 9.7679
    },
    {
      email: 'client2@mboagas.cm',
      password: hashedPassword,
      name: 'Marie Nguema',
      phone: '+237 6 77 98 76 54',
      role: UserRole.CLIENT,
      address: 'Bastos, Yaoundé',
      city: 'Yaoundé',
      latitude: 3.8480,
      longitude: 11.5021
    },
    {
      email: 'client3@mboagas.cm',
      password: hashedPassword,
      name: 'Pierre Fotso',
      phone: '+237 6 80 11 22 33',
      role: UserRole.CLIENT,
      address: 'Akwa, Douala',
      city: 'Douala',
      latitude: 4.0483,
      longitude: 9.7043
    },
    {
      email: 'client4@mboagas.cm',
      password: hashedPassword,
      name: 'Aminata Diallo',
      phone: '+237 6 90 22 33 44',
      role: UserRole.CLIENT,
      address: 'Nlongkak, Yaoundé',
      city: 'Yaoundé',
      latitude: 3.8667,
      longitude: 11.5167
    },
    // Suppliers
    {
      email: 'supplier@mboagas.cm',
      password: hashedPassword,
      name: 'TRADEX Distribution Douala',
      phone: '+237 3 33 42 15 67',
      role: UserRole.SUPPLIER,
      address: 'Zone Industrielle Bonaberi, Douala',
      city: 'Douala',
      latitude: 4.0511,
      longitude: 9.7679
    },
    {
      email: 'supplier2@mboagas.cm',
      password: hashedPassword,
      name: 'SCTM Distribution Yaoundé',
      phone: '+237 2 22 31 45 89',
      role: UserRole.SUPPLIER,
      address: 'Mvan, Yaoundé',
      city: 'Yaoundé',
      latitude: 3.8480,
      longitude: 11.5021
    },
    {
      email: 'supplier3@mboagas.cm',
      password: hashedPassword,
      name: 'TOTAL GAS Distribution Douala',
      phone: '+237 3 33 55 66 77',
      role: UserRole.SUPPLIER,
      address: 'Bassa, Douala',
      city: 'Douala',
      latitude: 4.0600,
      longitude: 9.7300
    },
    {
      email: 'supplier4@mboagas.cm',
      password: hashedPassword,
      name: 'BOCOM GAS Distribution Yaoundé',
      phone: '+237 2 22 66 77 88',
      role: UserRole.SUPPLIER,
      address: 'Emana, Yaoundé',
      city: 'Yaoundé',
      latitude: 3.8300,
      longitude: 11.4900
    },
    // Admin
    {
      email: 'admin@mboagas.cm',
      password: hashedPassword,
      name: 'Administrateur Principal',
      phone: '+237 6 99 00 11 22',
      role: UserRole.ADMIN,
      address: 'Siège Social Bonanjo, Douala',
      city: 'Douala',
      latitude: 4.0511,
      longitude: 9.7679
    },
    // Delivery Agents
    {
      email: 'delivery@mboagas.cm',
      password: hashedPassword,
      name: 'Paul Essomba',
      phone: '+237 6 50 22 33 44',
      role: UserRole.DELIVERY_AGENT,
      address: 'Makepe, Douala',
      city: 'Douala',
      latitude: 4.0700,
      longitude: 9.7500
    },
    {
      email: 'delivery2@mboagas.cm',
      password: hashedPassword,
      name: 'André Kamga',
      phone: '+237 6 55 44 33 22',
      role: UserRole.DELIVERY_AGENT,
      address: 'Mendong, Yaoundé',
      city: 'Yaoundé',
      latitude: 3.8200,
      longitude: 11.5100
    },
    {
      email: 'delivery3@mboagas.cm',
      password: hashedPassword,
      name: 'Emmanuel Ndi',
      phone: '+237 6 60 55 44 33',
      role: UserRole.DELIVERY_AGENT,
      address: 'Logpom, Douala',
      city: 'Douala',
      latitude: 4.0800,
      longitude: 9.7200
    }
  ]

  for (const userData of users) {
    const existingUser = await prisma.user.findFirst({
      where: { email: userData.email }
    })
    
    if (!existingUser) {
      await prisma.user.create({
        data: userData
      })
      console.log(`✅ Created user: ${userData.name}`)
    } else {
      console.log(`ℹ️  User already exists: ${userData.email}`)
    }
  }

  // Create demo suppliers with brand associations
  console.log('🏪 Creating demo suppliers...')
  const supplierDefs = [
    {
      email: 'supplier@mboagas.cm',
      companyName: 'TRADEX Distribution Douala',
      brandName: 'TRADEX'
    },
    {
      email: 'supplier2@mboagas.cm',
      companyName: 'SCTM Distribution Yaoundé',
      brandName: 'SCTM'
    },
    {
      email: 'supplier3@mboagas.cm',
      companyName: 'TOTAL GAS Distribution Douala',
      brandName: 'TOTAL GAS'
    },
    {
      email: 'supplier4@mboagas.cm',
      companyName: 'BOCOM GAS Distribution Yaoundé',
      brandName: 'BOCOM GAS'
    }
  ] as const

  for (const def of supplierDefs) {
    const user = await prisma.user.findUnique({ where: { email: def.email } })
    const brandId = createdBrands[def.brandName]
    if (!user || !brandId) {
      console.log(`⚠️  Skipping supplier ${def.companyName}: missing user or brand mapping`)
      continue
    }

    const existingSupplier = await prisma.supplier.findFirst({
      where: { userId: user.id }
    })

    if (!existingSupplier) {
      const supplier = await prisma.supplier.create({
        data: {
          userId: user.id,
          companyName: def.companyName,
          brandId: brandId,
          latitude: def.companyName.includes('Douala') ? 4.0511 : 3.8480, // Douala or Yaoundé
          longitude: def.companyName.includes('Douala') ? 9.7679 : 11.5021
        }
      })

      // Add inventory for this supplier's brand products
      const brandProducts = await prisma.product.findMany({
        where: { brandId }
      })

      for (const product of brandProducts) {
        await prisma.supplierProduct.create({
          data: {
            supplierId: supplier.id,
            productId: product.id,
            stock: Math.floor(Math.random() * 50) + 10, // Random stock between 10-60
            price: product.priceFull // Use default price
          }
        })
      }

      console.log(`✅ Created supplier: ${def.companyName} with inventory`)
    } else {
      console.log(`ℹ️  Supplier already exists for user ${def.email}`)
    }
  }

  console.log('')
  console.log('🎉 Mboagasbottlespace database seeded successfully!')
  console.log('📊 Summary:')
  console.log(`   - ${brands.length} brands`)
  console.log(`   - ${brands.length * sizes.length} products (${sizes.length} sizes × ${brands.length} brands)`)
  console.log(`   - ${users.length} users`)
  console.log(`   - ${supplierDefs.length} suppliers with inventory`)
  console.log('')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })