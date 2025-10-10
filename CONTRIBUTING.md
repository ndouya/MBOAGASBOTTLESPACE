# Contributing Guide

Thank you for considering contributing to the Gas Bottle Delivery API! This document provides guidelines and instructions for contributing.

## Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Getting Started](#getting-started)
- [Development Workflow](#development-workflow)
- [Coding Standards](#coding-standards)
- [Commit Guidelines](#commit-guidelines)
- [Pull Request Process](#pull-request-process)
- [Testing](#testing)
- [Documentation](#documentation)

## Code of Conduct

### Our Pledge

We are committed to providing a welcoming and inclusive environment for all contributors.

### Expected Behavior

- Be respectful and considerate
- Use welcoming and inclusive language
- Accept constructive criticism gracefully
- Focus on what's best for the community
- Show empathy towards others

### Unacceptable Behavior

- Harassment or discriminatory language
- Trolling or insulting comments
- Personal or political attacks
- Publishing others' private information
- Any conduct that could be considered inappropriate

## Getting Started

### Prerequisites

- Node.js v14 or higher
- MySQL 5.7 or higher
- Git
- Code editor (VS Code recommended)

### Setup Development Environment

1. **Fork the repository**
   ```bash
   # Click "Fork" on GitHub
   ```

2. **Clone your fork**
   ```bash
   git clone https://github.com/YOUR_USERNAME/windsurf-project.git
   cd windsurf-project
   ```

3. **Add upstream remote**
   ```bash
   git remote add upstream https://github.com/ORIGINAL_OWNER/windsurf-project.git
   ```

4. **Install dependencies**
   ```bash
   npm install
   ```

5. **Setup environment**
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

6. **Setup database**
   ```bash
   npm run prisma:generate
   npm run prisma:migrate
   npm run seed
   ```

7. **Start development server**
   ```bash
   npm run dev
   ```

## Development Workflow

### Creating a Feature Branch

```bash
# Update your main branch
git checkout main
git pull upstream main

# Create feature branch
git checkout -b feature/your-feature-name
```

### Branch Naming Convention

- `feature/` - New features (e.g., `feature/sms-notifications`)
- `fix/` - Bug fixes (e.g., `fix/order-validation`)
- `docs/` - Documentation updates (e.g., `docs/api-examples`)
- `refactor/` - Code refactoring (e.g., `refactor/auth-middleware`)
- `test/` - Adding tests (e.g., `test/order-controller`)
- `chore/` - Maintenance tasks (e.g., `chore/update-dependencies`)

### Making Changes

1. **Write clean, readable code**
2. **Follow existing code style**
3. **Add comments for complex logic**
4. **Update documentation if needed**
5. **Test your changes thoroughly**

### Database Schema Changes

If you modify the Prisma schema:

```bash
# Create migration
npm run prisma:migrate

# Update seed if needed
# Edit prisma/seed.js

# Test migration
npm run seed
```

## Coding Standards

### JavaScript Style Guide

#### General Rules

- Use ES6+ features
- Use `const` by default, `let` when reassignment is needed
- Never use `var`
- Use arrow functions for callbacks
- Use template literals for string interpolation
- Use async/await instead of callbacks

#### Naming Conventions

```javascript
// Variables and functions: camelCase
const userName = 'John';
function getUserById(id) { }

// Classes: PascalCase
class OrderService { }

// Constants: UPPER_SNAKE_CASE
const MAX_RETRY_ATTEMPTS = 3;

// Private methods: prefix with underscore
_privateMethod() { }

// Boolean variables: prefix with is/has/should
const isActive = true;
const hasPermission = false;
```

#### Code Structure

```javascript
// 1. Imports
const express = require('express');
const prisma = require('../config/database');

// 2. Constants
const MAX_ITEMS = 10;

// 3. Helper functions
const formatPrice = (price) => { };

// 4. Main functions
const createOrder = async (req, res) => {
  try {
    // Implementation
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Error message' });
  }
};

// 5. Exports
module.exports = { createOrder };
```

#### Error Handling

```javascript
// Always use try-catch for async operations
const getUser = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.params.id }
    });
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    res.json({ user });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Failed to fetch user' });
  }
};
```

#### Validation

```javascript
// Use express-validator for input validation
const { body } = require('express-validator');
const validate = require('../middleware/validator');

router.post(
  '/orders',
  [
    body('items').isArray({ min: 1 }),
    body('items.*.productId').notEmpty(),
    body('items.*.quantity').isInt({ min: 1 }),
    validate,
  ],
  createOrder
);
```

### API Design

#### RESTful Conventions

- Use plural nouns for resources: `/api/orders`, `/api/products`
- Use HTTP methods correctly:
  - `GET` - Retrieve resources
  - `POST` - Create resources
  - `PUT` - Update entire resource
  - `PATCH` - Partial update
  - `DELETE` - Delete resource

#### Response Format

```javascript
// Success response
{
  "message": "Operation successful",
  "data": { /* resource data */ }
}

// Error response
{
  "error": "Error message",
  "details": [ /* validation errors */ ]
}

// List response
{
  "items": [ /* array of resources */ ],
  "total": 100,
  "page": 1,
  "limit": 20
}
```

#### Status Codes

- `200` - Success
- `201` - Created
- `400` - Bad Request (validation errors)
- `401` - Unauthorized (not authenticated)
- `403` - Forbidden (not authorized)
- `404` - Not Found
- `500` - Internal Server Error

### Database Best Practices

#### Prisma Queries

```javascript
// Use select to limit fields
const user = await prisma.user.findUnique({
  where: { id },
  select: {
    id: true,
    email: true,
    firstName: true,
    // Don't include password
  }
});

// Use include for relations
const order = await prisma.order.findUnique({
  where: { id },
  include: {
    customer: true,
    orderItems: {
      include: {
        product: true
      }
    }
  }
});

// Use transactions for multiple operations
await prisma.$transaction(async (tx) => {
  await tx.order.update({ /* ... */ });
  await tx.inventory.update({ /* ... */ });
});
```

#### Indexes

Add indexes for frequently queried fields:

```prisma
model Order {
  // ...
  @@index([customerId])
  @@index([status])
  @@index([createdAt])
}
```

## Commit Guidelines

### Commit Message Format

```
<type>(<scope>): <subject>

<body>

<footer>
```

### Types

- `feat` - New feature
- `fix` - Bug fix
- `docs` - Documentation changes
- `style` - Code style changes (formatting)
- `refactor` - Code refactoring
- `test` - Adding tests
- `chore` - Maintenance tasks

### Examples

```bash
feat(auth): add password reset functionality

Implement password reset via email with token validation.
Tokens expire after 1 hour.

Closes #123

---

fix(orders): validate inventory before order creation

Check inventory availability before accepting orders to prevent
overselling.

Fixes #456

---

docs(api): update authentication examples

Add examples for all authentication endpoints with curl commands.
```

### Commit Best Practices

- Write clear, concise commit messages
- Use present tense ("add feature" not "added feature")
- Limit first line to 72 characters
- Reference issues and pull requests
- Keep commits atomic (one logical change per commit)

## Pull Request Process

### Before Submitting

1. **Update your branch**
   ```bash
   git checkout main
   git pull upstream main
   git checkout your-feature-branch
   git rebase main
   ```

2. **Run tests** (if available)
   ```bash
   npm test
   ```

3. **Check code style**
   ```bash
   npm run lint  # if configured
   ```

4. **Update documentation**
   - Update README.md if needed
   - Update API_TESTING_GUIDE.md for new endpoints
   - Add comments to complex code

### Creating Pull Request

1. **Push your branch**
   ```bash
   git push origin your-feature-branch
   ```

2. **Create PR on GitHub**
   - Go to your fork on GitHub
   - Click "New Pull Request"
   - Select your branch
   - Fill in the PR template

### PR Template

```markdown
## Description
Brief description of changes

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update

## Changes Made
- Change 1
- Change 2
- Change 3

## Testing
How to test these changes

## Screenshots (if applicable)

## Checklist
- [ ] Code follows project style guidelines
- [ ] Self-review completed
- [ ] Comments added for complex code
- [ ] Documentation updated
- [ ] No new warnings generated
- [ ] Tests added/updated (if applicable)
```

### Review Process

1. **Automated checks** must pass
2. **Code review** by maintainers
3. **Address feedback** if requested
4. **Approval** from at least one maintainer
5. **Merge** by maintainers

## Testing

### Manual Testing

Test all affected endpoints:

```bash
# Example: Testing order creation
curl -X POST http://localhost:3000/api/customer/orders \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"items":[{"productId":"full-6kg","quantity":1}],"deliveryAddressId":"address-id"}'
```

### Testing Checklist

- [ ] Happy path works correctly
- [ ] Error cases handled properly
- [ ] Validation works as expected
- [ ] Authorization checks work
- [ ] Database changes are correct
- [ ] No console errors
- [ ] Performance is acceptable

### Using Prisma Studio

```bash
npm run prisma:studio
```

Verify database changes visually.

## Documentation

### Code Comments

```javascript
/**
 * Creates a new order for a customer
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @returns {Promise<void>}
 */
const createOrder = async (req, res) => {
  // Implementation
};
```

### API Documentation

Update `README.md` and `API_TESTING_GUIDE.md` for:
- New endpoints
- Changed request/response formats
- New query parameters
- Authentication requirements

### Changelog

Update `CHANGELOG.md` under `[Unreleased]` section:

```markdown
## [Unreleased]

### Added
- New feature description

### Changed
- Changed feature description

### Fixed
- Bug fix description
```

## Questions?

- Open an issue for bugs or feature requests
- Start a discussion for questions
- Contact maintainers for urgent matters

## License

By contributing, you agree that your contributions will be licensed under the MIT License.

---

**Thank you for contributing! 🎉**
