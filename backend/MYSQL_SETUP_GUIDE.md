# MySQL Database Setup Guide for Parrot OS

## Step 1: Install MySQL Server

```bash
# Update package list
sudo apt update

# Install MySQL server
sudo apt install mysql-server

# Start MySQL service
sudo systemctl start mysql

# Enable MySQL to start on boot
sudo systemctl enable mysql

# Check MySQL status
sudo systemctl status mysql
```

## Step 2: Secure MySQL Installation

```bash
# Run MySQL security script
sudo mysql_secure_installation
```

**Follow these prompts:**
- Set root password: **YES** (choose a strong password)
- Remove anonymous users: **YES**
- Disallow root login remotely: **YES**
- Remove test database: **YES**
- Reload privilege tables: **YES**

## Step 3: Create Database and User

```bash
# Login to MySQL as root
sudo mysql -u root -p

# Or if no password was set during installation:
sudo mysql
```

**In MySQL console, run:**
```sql
-- Create database for MboaGasBottleSpace
CREATE DATABASE mboagasbottlespace;

-- Create a dedicated user for the application
CREATE USER 'mboagas_user'@'localhost' IDENTIFIED BY 'your_secure_password_here';

-- Grant all privileges on the database to the user
GRANT ALL PRIVILEGES ON mboagasbottlespace.* TO 'mboagas_user'@'localhost';

-- Flush privileges
FLUSH PRIVILEGES;

-- Show databases to verify
SHOW DATABASES;

-- Exit MySQL
EXIT;
```

## Step 4: Test Connection

```bash
# Test connection with the new user
mysql -u mboagas_user -p mboagasbottlespace
```

## Step 5: Configure MySQL for Development

Edit MySQL configuration file:
```bash
sudo nano /etc/mysql/mysql.conf.d/mysqld.cnf
```

**Add/modify these settings:**
```ini
[mysqld]
# Bind to all interfaces (for development only)
bind-address = 0.0.0.0

# Increase max connections
max_connections = 200

# Set timezone
default-time-zone = '+01:00'

# Enable general log (optional, for debugging)
general_log = 1
general_log_file = /var/log/mysql/general.log
```

**Restart MySQL:**
```bash
sudo systemctl restart mysql
```

## Step 6: Firewall Configuration (if needed)

```bash
# Allow MySQL through firewall
sudo ufw allow 3306/tcp

# Or for specific IP only (more secure)
sudo ufw allow from YOUR_IP_ADDRESS to any port 3306
```

## Database Connection Details

**Use these details in your .env file:**
```env
DATABASE_URL="mysql://mboagas_user:your_secure_password_here@localhost:3306/mboagasbottlespace"
```

## Troubleshooting

### If MySQL won't start:
```bash
# Check logs
sudo journalctl -u mysql.service

# Reset MySQL if needed
sudo systemctl stop mysql
sudo systemctl start mysql
```

### If you forgot root password:
```bash
# Stop MySQL
sudo systemctl stop mysql

# Start MySQL in safe mode
sudo mysqld_safe --skip-grant-tables &

# Login without password
mysql -u root

# Reset password
ALTER USER 'root'@'localhost' IDENTIFIED BY 'new_password';
FLUSH PRIVILEGES;
EXIT;

# Restart MySQL normally
sudo systemctl restart mysql
```

### Check MySQL version:
```bash
mysql --version
```

## Next Steps

After completing this setup:
1. Note down your database credentials
2. Update the .env file in the backend project
3. Run Prisma migrations to create tables
4. Start the Node.js backend server

**Security Note:** For production, always use strong passwords and restrict database access to specific IP addresses only.
