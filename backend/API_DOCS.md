# MboaGasBottleSpace API Overview

Base URL: `http://localhost:5000/api`

Auth: Bearer token in `Authorization` header.

## Auth
- `POST /auth/register`
  - Body: `{ email, password, name, phoneNumber, userType: 'CUSTOMER'|'SUPPLIER'|'DELIVERY_AGENT'|'ADMIN', ... }`
  - Supplier extras: `companyName`, `businessLicense?`
  - Customer extras: `address?` (stored on User), `latitude?`, `longitude?` (stored on Customer)
- `POST /auth/login`
  - Body: `{ email, password }`
- `GET /auth/me` (requires token)

## Users (Admin-only unless noted)
- `GET /users` (ADMIN)
  - Query: `page`, `limit`, `userType?`, `search?`
- `GET /users/:id` (owner or ADMIN)
- `POST /users` (ADMIN) — create user of any type
- `PUT /users/:id` (owner or ADMIN)
- `PATCH /users/:id/password` (owner or ADMIN)
- `PATCH /users/:id/status` (ADMIN) — activate/deactivate
- `DELETE /users/:id` (ADMIN)
- `GET /users/stats/overview` (ADMIN)
- `GET /users/suppliers/list` (auth)
- `GET /users/delivery-agents/list` (ADMIN)

## Customer
- `POST /customer/register`
- `POST /customer/login`
- `GET /customer/profile`
- `PUT /customer/profile`
- `GET /customer/products`
- `POST /customer/orders`
- `GET /customer/orders`
- `GET /customer/orders/:orderId/track` — returns `{ status, driverLocation, customerLocation, estimatedArrival }`
- `PUT /customer/orders/:orderId/cancel`

## Supplier
- `GET /supplier/dashboard`
- `GET /supplier/profile`
- `PUT /supplier/profile`
- `GET /supplier/products`
- `POST /supplier/products`
- `PUT /supplier/products/:productId`
- `DELETE /supplier/products/:productId`
- `GET /supplier/orders`
- `GET /supplier/reports`

## Delivery Agent
- `GET /agent/dashboard`
- `GET /agent/profile`
- `PUT /agent/profile`
- `PUT /agent/availability`
- `POST /agent/jobs/:orderId/accept`
- `PUT /agent/orders/:orderId/status` (PREPARING | OUT_FOR_DELIVERY | DELIVERED)
- `GET /agent/orders`
- `GET /agent/jobs/available`
- `GET /agent/earnings`

## Products
- `GET /products`

## Orders
- `GET /orders`
- `GET /orders/:orderId`
- `PUT /orders/:orderId/status`

## Payments
- `GET /payments`
- `GET /payments/:id`

## Ratings
- `GET /ratings`
- `DELETE /ratings/:id`

## Chats
- `GET /chats`
- `GET /chats/:id/messages`
- `POST /chats/:id/messages`

## Notifications
- `GET /notifications`
- `POST /notifications`
- `POST /notifications/broadcast`

## Location (OSM/Nominatim backed)
- `POST /location/geocode` — `{ address, countryCode? }`
- `POST /location/reverse-geocode` — `{ latitude, longitude }`
- `POST /location/update-location` (DELIVERY_AGENT)
- `POST /location/route` — `{ startLatitude, startLongitude, endLatitude, endLongitude }`
- `GET /location/nearby-agents?latitude=..&longitude=..&radius=..` (ADMIN, CUSTOMER)
- `GET /location/agent/:agentId` (ADMIN, delivery agent themself, or customer with active order)
