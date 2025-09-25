# MBOA Gas Bottle Delivery Platform

[![CI - Backend Tests](https://github.com/ndouya/MBOAGASBOTTLESPACE/actions/workflows/backend-tests.yml/badge.svg)](https://github.com/ndouya/MBOAGASBOTTLESPACE/actions/workflows/backend-tests.yml)
![Node >= 18](https://img.shields.io/badge/node-%3E%3D18.x-brightgreen)
![Monorepo](https://img.shields.io/badge/repo-monorepo-blue)

A monorepo powering gas bottle supply, purchase, and delivery operations in Yaoundé, Cameroon. It includes a Node.js backend API, mobile apps, and web frontends for suppliers and admins.

## Key Features
- Real-time order management and tracking
- Customer and supplier flows (auth, products, orders, payments)
- Notifications and chats
- Geo-location support for deliveries
- Automated CI for backend tests via GitHub Actions

## Tech Stack
- Backend: Node.js, Express, Prisma, Jest (tests)
- Frontends:
  - `customer-app/`: React Native (mobile)
  - `supplier-web-app/`: React + Tailwind (web)
  - `admin-web-app/`: Admin interface (submodule)
  - `delivery-agent/`: Driver/agent app (submodule)
- Database: MySQL
- Realtime: Socket.io

## Repository Structure
```
.
├─ backend/                 # REST API, Prisma schema, tests
├─ customer-app/            # Customer mobile app (React Native)
├─ supplier-web-app/        # Supplier web dashboard (React)
├─ delivery-agent/          # Delivery agent app (submodule)
├─ admin-web-app/           # Admin web app (submodule)
├─ .github/workflows/       # CI pipelines
├─ BACKEND_SETUP_GUIDE.md   # Backend environment & run guide
├─ IMAGE_SETUP_GUIDE.md     # Image setup documentation
├─ DEVELOPMENT_ROADMAP.md   # Planned features & milestones
```

Note: `admin-web-app`, `customer-app`, and `delivery-agent` may be configured as Git submodules. When cloning, use:

```
git clone --recurse-submodules https://github.com/ndouya/MBOAGASBOTTLESPACE.git
# If already cloned
git submodule update --init --recursive
```

## Quick Start

### Prerequisites
- Node.js >= 18, npm or yarn
- MySQL 8+

### 1) Backend API
See `BACKEND_SETUP_GUIDE.md` and `backend/README.md` for full details. Typical steps:

```
cd backend
npm install

# Configure environment
cp .env.example .env
# Edit .env with your DB credentials (see backend/MYSQL_SETUP_GUIDE.md)

# Run database migrations and seed (if applicable)
# npx prisma migrate dev
# node src/seeds/seedData.js

# Start the API
npm run dev
```

API documentation: `backend/API_DOCS.md`

### 2) Customer Mobile App
```
cd customer-app
npm install
npm start
```

### 3) Supplier Web App
```
cd supplier-web-app
npm install
npm start
```

### 4) Delivery Agent App
If configured as a submodule, initialize as shown above, then follow its local README.

## Continuous Integration
Backend tests run on every push via GitHub Actions:

- Workflow: `.github/workflows/backend-tests.yml`
- Status badge at the top of this README

## Contributing
- Open an issue for bugs/feature requests
- Use feature branches and pull requests
- Write tests where applicable (`backend/src/__tests__/`)

## License
License to be added. If you have a preferred license (e.g., MIT), add a `LICENSE` file to the repository.
