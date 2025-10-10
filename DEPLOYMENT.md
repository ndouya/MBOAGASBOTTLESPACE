# Deployment Guide

This guide covers deploying your Gas Bottle Delivery API to production.

## Pre-Deployment Checklist

### Security
- [ ] Change `JWT_SECRET` to a strong random string (32+ characters)
- [ ] Update all default passwords
- [ ] Enable HTTPS/SSL
- [ ] Configure CORS for specific origins only
- [ ] Set up rate limiting
- [ ] Enable helmet.js for security headers
- [ ] Validate all environment variables

### Database
- [ ] Use production database (not local MySQL)
- [ ] Set up database backups
- [ ] Configure connection pooling
- [ ] Test database performance
- [ ] Set up monitoring

### Environment
- [ ] Set `NODE_ENV=production`
- [ ] Configure proper logging
- [ ] Set up error tracking (e.g., Sentry)
- [ ] Configure monitoring (e.g., New Relic)
- [ ] Set up health checks

## Deployment Options

### Option 1: Railway (Recommended - Easy)

Railway provides easy deployment with MySQL support.

#### Steps:

1. **Install Railway CLI**
```bash
npm install -g @railway/cli
```

2. **Login to Railway**
```bash
railway login
```

3. **Initialize Project**
```bash
railway init
```

4. **Add MySQL Database**
- Go to Railway dashboard
- Click "New" → "Database" → "MySQL"
- Copy the `DATABASE_URL`

5. **Set Environment Variables**
```bash
railway variables set JWT_SECRET="your-super-secret-key-here"
railway variables set NODE_ENV="production"
```

6. **Deploy**
```bash
railway up
```

7. **Run Migrations**
```bash
railway run npm run prisma:migrate
railway run npm run seed
```

### Option 2: Heroku

#### Steps:

1. **Install Heroku CLI**
```bash
# Download from https://devcenter.heroku.com/articles/heroku-cli
```

2. **Login**
```bash
heroku login
```

3. **Create App**
```bash
heroku create your-gas-delivery-api
```

4. **Add MySQL (ClearDB or JawsDB)**
```bash
heroku addons:create cleardb:ignite
# Or
heroku addons:create jawsdb:kitefin
```

5. **Get Database URL**
```bash
heroku config:get CLEARDB_DATABASE_URL
# Copy and set as DATABASE_URL
heroku config:set DATABASE_URL="mysql://..."
```

6. **Set Environment Variables**
```bash
heroku config:set JWT_SECRET="your-secret-key"
heroku config:set NODE_ENV="production"
```

7. **Deploy**
```bash
git push heroku main
```

8. **Run Migrations**
```bash
heroku run npm run prisma:migrate
heroku run npm run seed
```

### Option 3: DigitalOcean App Platform

#### Steps:

1. **Create Account** at digitalocean.com

2. **Create MySQL Database**
- Go to Databases → Create Database
- Choose MySQL
- Copy connection details

3. **Create App**
- Go to Apps → Create App
- Connect GitHub repository
- Choose branch

4. **Configure Environment**
```env
DATABASE_URL=mysql://user:pass@host:port/db
JWT_SECRET=your-secret-key
NODE_ENV=production
PORT=8080
```

5. **Add Build Command**
```bash
npm install && npm run prisma:generate
```

6. **Add Run Command**
```bash
npm start
```

7. **Deploy**
- Click "Create Resources"
- Wait for deployment

8. **Run Migrations** (via console)
```bash
npm run prisma:migrate
npm run seed
```

### Option 4: AWS EC2 (Advanced)

#### Steps:

1. **Launch EC2 Instance**
- Ubuntu 22.04 LTS
- t2.micro or larger
- Configure security group (ports 22, 80, 443, 3000)

2. **Connect to Instance**
```bash
ssh -i your-key.pem ubuntu@your-ec2-ip
```

3. **Install Node.js**
```bash
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs
```

4. **Install MySQL**
```bash
sudo apt update
sudo apt install mysql-server
sudo mysql_secure_installation
```

5. **Clone Repository**
```bash
git clone your-repo-url
cd windsurf-project
npm install
```

6. **Configure Environment**
```bash
nano .env
# Add your configuration
```

7. **Run Migrations**
```bash
npm run prisma:generate
npm run prisma:migrate
npm run seed
```

8. **Install PM2**
```bash
sudo npm install -g pm2
pm2 start src/server.js --name gas-delivery-api
pm2 startup
pm2 save
```

9. **Configure Nginx (Optional)**
```bash
sudo apt install nginx
sudo nano /etc/nginx/sites-available/default
```

Add:
```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

```bash
sudo nginx -t
sudo systemctl restart nginx
```

### Option 5: Docker Deployment

#### Create Dockerfile

```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY prisma ./prisma/
RUN npx prisma generate

COPY . .

EXPOSE 3000

CMD ["npm", "start"]
```

#### Create docker-compose.yml

```yaml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      - DATABASE_URL=mysql://root:password@db:3306/gas_delivery_db
      - JWT_SECRET=your-secret-key
      - NODE_ENV=production
    depends_on:
      - db

  db:
    image: mysql:8
    environment:
      - MYSQL_ROOT_PASSWORD=password
      - MYSQL_DATABASE=gas_delivery_db
    volumes:
      - mysql_data:/var/lib/mysql
    ports:
      - "3306:3306"

volumes:
  mysql_data:
```

#### Deploy

```bash
docker-compose up -d
docker-compose exec app npm run prisma:migrate
docker-compose exec app npm run seed
```

## Database Options

### Option 1: PlanetScale (Recommended)

Free tier with serverless MySQL:

1. Create account at planetscale.com
2. Create database
3. Get connection string
4. Use in `DATABASE_URL`

### Option 2: AWS RDS

1. Create MySQL instance
2. Configure security groups
3. Get endpoint
4. Use in `DATABASE_URL`

### Option 3: DigitalOcean Managed MySQL

1. Create managed database
2. Configure firewall
3. Get connection details
4. Use in `DATABASE_URL`

## Environment Variables for Production

```env
# Database
DATABASE_URL="mysql://user:pass@host:port/database"

# JWT
JWT_SECRET="use-a-very-strong-random-string-here-at-least-32-characters"
JWT_EXPIRES_IN="7d"

# Server
PORT=3000
NODE_ENV="production"

# Admin (Optional - for first setup)
ADMIN_EMAIL="admin@yourdomain.com"
ADMIN_PASSWORD="change-this-immediately"
```

## Post-Deployment Steps

### 1. Test API
```bash
curl https://your-api-url.com/health
```

### 2. Create Admin User
```bash
# If not seeded, create via API or database
```

### 3. Change Default Passwords
- Login to each default account
- Change passwords via API

### 4. Set Up Monitoring

#### Health Check Endpoint
```bash
# Add to monitoring service
GET https://your-api-url.com/health
```

#### Log Monitoring
- Set up log aggregation (Loggly, Papertrail)
- Monitor error rates
- Set up alerts

### 5. Set Up Backups

#### Database Backups
```bash
# Automated daily backups
mysqldump -u user -p database > backup.sql
```

#### Application Backups
- Use version control (Git)
- Tag releases
- Keep deployment history

## Performance Optimization

### 1. Enable Compression
```javascript
// In src/app.js
const compression = require('compression');
app.use(compression());
```

### 2. Add Caching
```javascript
// For frequently accessed data
const NodeCache = require('node-cache');
const cache = new NodeCache({ stdTTL: 600 });
```

### 3. Database Indexing
```prisma
// In schema.prisma
@@index([customerId])
@@index([status])
```

### 4. Connection Pooling
```env
DATABASE_URL="mysql://user:pass@host:port/db?connection_limit=10"
```

## Security Hardening

### 1. Install Helmet
```bash
npm install helmet
```

```javascript
// In src/app.js
const helmet = require('helmet');
app.use(helmet());
```

### 2. Rate Limiting
```bash
npm install express-rate-limit
```

```javascript
const rateLimit = require('express-rate-limit');

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});

app.use('/api/', limiter);
```

### 3. CORS Configuration
```javascript
// In src/app.js
app.use(cors({
  origin: ['https://your-frontend.com'],
  credentials: true
}));
```

## Monitoring & Logging

### Set Up Sentry (Error Tracking)
```bash
npm install @sentry/node
```

```javascript
// In src/server.js
const Sentry = require('@sentry/node');

Sentry.init({
  dsn: 'your-sentry-dsn',
  environment: process.env.NODE_ENV,
});
```

### Set Up Winston (Logging)
```bash
npm install winston
```

```javascript
const winston = require('winston');

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' }),
  ],
});
```

## SSL/HTTPS Setup

### Using Let's Encrypt (Free)
```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com
```

### Using Cloudflare (Free)
1. Add domain to Cloudflare
2. Update nameservers
3. Enable SSL/TLS (Full)
4. Enable Always Use HTTPS

## Scaling Considerations

### Horizontal Scaling
- Use load balancer (Nginx, AWS ELB)
- Deploy multiple instances
- Use session store (Redis)

### Vertical Scaling
- Increase server resources
- Optimize database queries
- Add caching layer

### Database Scaling
- Read replicas
- Connection pooling
- Query optimization
- Indexing

## Maintenance

### Regular Updates
```bash
npm update
npm audit fix
```

### Database Maintenance
```sql
OPTIMIZE TABLE users;
ANALYZE TABLE orders;
```

### Backup Schedule
- Daily database backups
- Weekly full backups
- Monthly archive backups

## Troubleshooting

### Issue: High Memory Usage
- Check for memory leaks
- Optimize queries
- Add pagination

### Issue: Slow Responses
- Add database indexes
- Enable caching
- Optimize queries

### Issue: Connection Timeouts
- Increase connection pool
- Check database performance
- Add retry logic

## Support & Resources

- Prisma Docs: https://www.prisma.io/docs
- Express.js Docs: https://expressjs.com
- Node.js Best Practices: https://github.com/goldbergyoni/nodebestpractices

---

**Good luck with your deployment! 🚀**
