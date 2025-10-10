/**
 * Setup Verification Script
 * Run this script to verify your development environment is properly configured
 * Usage: node verify-setup.js
 */

const fs = require('fs');
const path = require('path');

console.log('\n🔍 Gas Bottle Delivery API - Setup Verification\n');
console.log('='.repeat(60));

let hasErrors = false;
let hasWarnings = false;

// Check Node.js version
console.log('\n📦 Checking Node.js version...');
const nodeVersion = process.version;
const majorVersion = parseInt(nodeVersion.split('.')[0].substring(1));
if (majorVersion >= 14) {
  console.log(`✅ Node.js ${nodeVersion} (OK)`);
} else {
  console.log(`❌ Node.js ${nodeVersion} (Requires v14 or higher)`);
  hasErrors = true;
}

// Check if .env file exists
console.log('\n🔐 Checking environment configuration...');
if (fs.existsSync('.env')) {
  console.log('✅ .env file exists');
  
  // Check if .env has required variables
  const envContent = fs.readFileSync('.env', 'utf8');
  const requiredVars = ['DATABASE_URL', 'JWT_SECRET', 'PORT'];
  const missingVars = [];
  
  requiredVars.forEach(varName => {
    if (!envContent.includes(varName)) {
      missingVars.push(varName);
    }
  });
  
  if (missingVars.length > 0) {
    console.log(`⚠️  Missing environment variables: ${missingVars.join(', ')}`);
    hasWarnings = true;
  } else {
    console.log('✅ All required environment variables present');
  }
} else {
  console.log('❌ .env file not found');
  console.log('   Run: cp .env.example .env');
  hasErrors = true;
}

// Check if node_modules exists
console.log('\n📚 Checking dependencies...');
if (fs.existsSync('node_modules')) {
  console.log('✅ node_modules directory exists');
  
  // Check key dependencies
  const keyDeps = [
    '@prisma/client',
    'express',
    'jsonwebtoken',
    'bcryptjs',
    'express-validator'
  ];
  
  const missingDeps = [];
  keyDeps.forEach(dep => {
    if (!fs.existsSync(path.join('node_modules', dep))) {
      missingDeps.push(dep);
    }
  });
  
  if (missingDeps.length > 0) {
    console.log(`⚠️  Missing dependencies: ${missingDeps.join(', ')}`);
    console.log('   Run: npm install');
    hasWarnings = true;
  } else {
    console.log('✅ All key dependencies installed');
  }
} else {
  console.log('❌ node_modules not found');
  console.log('   Run: npm install');
  hasErrors = true;
}

// Check Prisma setup
console.log('\n🗄️  Checking Prisma configuration...');
if (fs.existsSync('prisma/schema.prisma')) {
  console.log('✅ Prisma schema exists');
} else {
  console.log('❌ Prisma schema not found');
  hasErrors = true;
}

if (fs.existsSync('node_modules/.prisma/client')) {
  console.log('✅ Prisma Client generated');
} else {
  console.log('⚠️  Prisma Client not generated');
  console.log('   Run: npm run prisma:generate');
  hasWarnings = true;
}

// Check source files
console.log('\n📁 Checking source files...');
const requiredFiles = [
  'src/app.js',
  'src/server.js',
  'src/config/database.js',
  'src/controllers/authController.js',
  'src/controllers/customerController.js',
  'src/controllers/supplierController.js',
  'src/controllers/deliveryAgentController.js',
  'src/controllers/adminController.js',
  'src/routes/authRoutes.js',
  'src/routes/customerRoutes.js',
  'src/routes/supplierRoutes.js',
  'src/routes/deliveryAgentRoutes.js',
  'src/routes/adminRoutes.js',
  'src/middleware/auth.js',
  'src/middleware/validator.js',
  'src/utils/helpers.js',
  'prisma/seed.js'
];

let missingFiles = 0;
requiredFiles.forEach(file => {
  if (!fs.existsSync(file)) {
    console.log(`❌ Missing: ${file}`);
    missingFiles++;
    hasErrors = true;
  }
});

if (missingFiles === 0) {
  console.log(`✅ All ${requiredFiles.length} required files present`);
}

// Check documentation
console.log('\n📖 Checking documentation...');
const docFiles = [
  'README.md',
  'QUICK_START.md',
  'API_TESTING_GUIDE.md',
  'DEPLOYMENT.md',
  'CONTRIBUTING.md',
  'CHANGELOG.md',
  'PROJECT_SUMMARY.md'
];

let missingDocs = 0;
docFiles.forEach(file => {
  if (!fs.existsSync(file)) {
    console.log(`⚠️  Missing: ${file}`);
    missingDocs++;
  }
});

if (missingDocs === 0) {
  console.log(`✅ All ${docFiles.length} documentation files present`);
} else {
  hasWarnings = true;
}

// Summary
console.log('\n' + '='.repeat(60));
console.log('\n📊 Verification Summary:\n');

if (!hasErrors && !hasWarnings) {
  console.log('🎉 Perfect! Your setup is complete and ready to go!\n');
  console.log('Next steps:');
  console.log('  1. Create MySQL database: CREATE DATABASE gas_delivery_db;');
  console.log('  2. Run migrations: npm run prisma:migrate');
  console.log('  3. Seed database: npm run seed');
  console.log('  4. Start server: npm run dev');
  console.log('\n✨ Server will be available at http://localhost:3000\n');
} else if (hasErrors) {
  console.log('❌ Setup incomplete. Please fix the errors above.\n');
  console.log('Quick fix commands:');
  if (!fs.existsSync('.env')) {
    console.log('  cp .env.example .env');
  }
  if (!fs.existsSync('node_modules')) {
    console.log('  npm install');
  }
  if (!fs.existsSync('node_modules/.prisma/client')) {
    console.log('  npm run prisma:generate');
  }
  console.log('\nThen run this script again: node verify-setup.js\n');
} else if (hasWarnings) {
  console.log('⚠️  Setup mostly complete but has some warnings.\n');
  console.log('You can proceed, but consider fixing the warnings above.\n');
}

console.log('📚 For detailed setup instructions, see QUICK_START.md');
console.log('📡 For API documentation, see README.md');
console.log('🧪 For testing guide, see API_TESTING_GUIDE.md\n');

process.exit(hasErrors ? 1 : 0);
