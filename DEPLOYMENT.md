# Deployment Guide - AdEase ChatGPT App

Comprehensive deployment guide for production environments.

## 🎯 Pre-Deployment Checklist

### 1. Facebook App Configuration

- [ ] Facebook App created in Facebook Developers Console
- [ ] Marketing API access approved
- [ ] Required permissions configured:
  - `ads_management`
  - `ads_read`
  - `business_management`
  - `pages_show_list`
  - `pages_read_engagement`
- [ ] OAuth redirect URIs configured
- [ ] App domains whitelisted
- [ ] Privacy Policy URL set
- [ ] Terms of Service URL set

### 2. Environment Configuration

```bash
# Generate secure encryption key (32+ characters)
openssl rand -base64 32

# Generate secure session secret
openssl rand -base64 32
```

Update `.env` file:

```env
NODE_ENV=production
PORT=3000
BASE_URL=https://your-domain.com

FACEBOOK_APP_ID=812235710403655
FACEBOOK_APP_SECRET=f608bb9c79a114c6167e3d11fa10b743

ENCRYPTION_KEY=<generated-key>
SESSION_SECRET=<generated-secret>

ALLOWED_ORIGINS=https://chat.openai.com,https://your-domain.com

LOG_LEVEL=warn
```

### 3. Security Hardening

- [ ] Use environment variables (never hardcode secrets)
- [ ] Enable HTTPS/TLS
- [ ] Configure firewall rules
- [ ] Set up DDoS protection (Cloudflare, AWS Shield, etc.)
- [ ] Enable rate limiting
- [ ] Set up monitoring and alerting
- [ ] Configure database backups
- [ ] Implement log rotation

## 🚀 Deployment Options

### Option 1: AWS EC2

#### Step 1: Launch EC2 Instance

```bash
# Recommended: Ubuntu 22.04 LTS
# Instance type: t3.medium or larger
# Security group: Allow HTTP (80), HTTPS (443), SSH (22)
```

#### Step 2: Install Dependencies

```bash
# Connect to instance
ssh -i your-key.pem ubuntu@your-instance-ip

# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js 18
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Install PM2
sudo npm install -g pm2

# Install Nginx
sudo apt install -y nginx

# Install certbot for SSL
sudo apt install -y certbot python3-certbot-nginx
```

#### Step 3: Deploy Application

```bash
# Clone repository
git clone <your-repo-url> /var/www/adease-chatgpt
cd /var/www/adease-chatgpt

# Install dependencies
npm ci --only=production

# Create .env file
nano .env
# Paste production environment variables

# Build
npm run build

# Start with PM2
pm2 start dist/index.js --name adease-chatgpt
pm2 startup
pm2 save
```

#### Step 4: Configure Nginx

```nginx
# /etc/nginx/sites-available/adease-chatgpt

server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

```bash
# Enable site
sudo ln -s /etc/nginx/sites-available/adease-chatgpt /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx

# Set up SSL with Let's Encrypt
sudo certbot --nginx -d your-domain.com
```

#### Step 5: Monitoring

```bash
# View logs
pm2 logs adease-chatgpt

# Monitor resources
pm2 monit

# Check status
pm2 status
```

### Option 2: Docker + Docker Compose

#### Dockerfile

```dockerfile
FROM node:18-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./
RUN npm ci

# Copy source
COPY . .

# Build
RUN npm run build

# Production image
FROM node:18-alpine

WORKDIR /app

# Copy built files
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package*.json ./

# Create directories
RUN mkdir -p logs data

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

# Start
CMD ["npm", "start"]
```

#### docker-compose.yml

```yaml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
    env_file:
      - .env
    volumes:
      - ./data:/app/data
      - ./logs:/app/logs
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3000/health"]
      interval: 30s
      timeout: 3s
      retries: 3
      start_period: 40s

  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf:ro
      - ./ssl:/etc/nginx/ssl:ro
    depends_on:
      - app
    restart: unless-stopped
```

#### Deployment Commands

```bash
# Build and start
docker-compose up -d

# View logs
docker-compose logs -f

# Restart
docker-compose restart

# Stop
docker-compose down

# Update
git pull
docker-compose up -d --build
```

### Option 3: AWS ECS (Fargate)

#### Step 1: Create ECR Repository

```bash
aws ecr create-repository --repository-name adease-chatgpt

# Build and push image
docker build -t adease-chatgpt .
docker tag adease-chatgpt:latest <account-id>.dkr.ecr.<region>.amazonaws.com/adease-chatgpt:latest
aws ecr get-login-password --region <region> | docker login --username AWS --password-stdin <account-id>.dkr.ecr.<region>.amazonaws.com
docker push <account-id>.dkr.ecr.<region>.amazonaws.com/adease-chatgpt:latest
```

#### Step 2: Create Task Definition

```json
{
  "family": "adease-chatgpt",
  "networkMode": "awsvpc",
  "requiresCompatibilities": ["FARGATE"],
  "cpu": "512",
  "memory": "1024",
  "containerDefinitions": [
    {
      "name": "adease-chatgpt",
      "image": "<account-id>.dkr.ecr.<region>.amazonaws.com/adease-chatgpt:latest",
      "portMappings": [
        {
          "containerPort": 3000,
          "protocol": "tcp"
        }
      ],
      "environment": [
        {
          "name": "NODE_ENV",
          "value": "production"
        }
      ],
      "secrets": [
        {
          "name": "FACEBOOK_APP_SECRET",
          "valueFrom": "arn:aws:secretsmanager:region:account:secret:fb-app-secret"
        },
        {
          "name": "ENCRYPTION_KEY",
          "valueFrom": "arn:aws:secretsmanager:region:account:secret:encryption-key"
        }
      ],
      "logConfiguration": {
        "logDriver": "awslogs",
        "options": {
          "awslogs-group": "/ecs/adease-chatgpt",
          "awslogs-region": "<region>",
          "awslogs-stream-prefix": "ecs"
        }
      }
    }
  ]
}
```

#### Step 3: Create ECS Service

```bash
aws ecs create-service \
  --cluster adease-cluster \
  --service-name adease-chatgpt \
  --task-definition adease-chatgpt \
  --desired-count 2 \
  --launch-type FARGATE \
  --network-configuration "awsvpcConfiguration={subnets=[subnet-xxx],securityGroups=[sg-xxx],assignPublicIp=ENABLED}" \
  --load-balancers "targetGroupArn=arn:aws:elasticloadbalancing:region:account:targetgroup/adease-tg,containerName=adease-chatgpt,containerPort=3000"
```

### Option 4: Google Cloud Run

```bash
# Build and deploy
gcloud builds submit --tag gcr.io/<project-id>/adease-chatgpt

gcloud run deploy adease-chatgpt \
  --image gcr.io/<project-id>/adease-chatgpt \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars NODE_ENV=production \
  --set-secrets FACEBOOK_APP_SECRET=fb-app-secret:latest,ENCRYPTION_KEY=encryption-key:latest
```

## 📊 Monitoring & Observability

### CloudWatch (AWS)

```bash
# Create log group
aws logs create-log-group --log-group-name /adease/chatgpt

# Set retention
aws logs put-retention-policy --log-group-name /adease/chatgpt --retention-in-days 30
```

### Application Performance Monitoring

Consider integrating:
- **New Relic** - Full APM
- **Datadog** - Infrastructure + APM
- **Sentry** - Error tracking
- **Prometheus + Grafana** - Custom metrics

### Health Monitoring

```bash
# Set up uptime monitoring (e.g., UptimeRobot, Pingdom)
# Monitor endpoint: https://your-domain.com/health

# Expected response:
{
  "status": "ok",
  "timestamp": "2025-10-08T...",
  "uptime": 123456,
  "environment": "production"
}
```

## 🔧 Maintenance

### Database Backups

```bash
# Backup script (add to cron)
#!/bin/bash
BACKUP_DIR="/backups/adease"
DATE=$(date +%Y%m%d_%H%M%S)

mkdir -p $BACKUP_DIR
cp /var/www/adease-chatgpt/data/adease.db $BACKUP_DIR/adease_$DATE.db

# Keep only last 30 days
find $BACKUP_DIR -name "adease_*.db" -mtime +30 -delete
```

### Log Rotation

```bash
# /etc/logrotate.d/adease-chatgpt
/var/www/adease-chatgpt/logs/*.log {
    daily
    rotate 14
    compress
    delaycompress
    notifempty
    create 0640 www-data www-data
    sharedscripts
    postrotate
        pm2 reloadLogs
    endscript
}
```

### Updating Application

```bash
# Zero-downtime deployment
cd /var/www/adease-chatgpt
git pull
npm ci --only=production
npm run build
pm2 reload adease-chatgpt
```

## 🚨 Troubleshooting

### Common Issues

1. **Port already in use**
   ```bash
   sudo lsof -i :3000
   sudo kill -9 <PID>
   ```

2. **Database locked**
   ```bash
   # Stop all processes
   pm2 stop adease-chatgpt
   # Remove lock
   rm data/adease.db-wal data/adease.db-shm
   # Restart
   pm2 start adease-chatgpt
   ```

3. **Memory issues**
   ```bash
   # Increase Node.js memory limit
   pm2 start dist/index.js --name adease-chatgpt --node-args="--max-old-space-size=2048"
   ```

## 📈 Scaling

### Horizontal Scaling

For high traffic, use:
- **Load Balancer** (ALB, NLB, or Nginx)
- **Multiple instances** behind load balancer
- **Shared database** (PostgreSQL instead of SQLite)
- **Redis** for session management
- **Queue system** (SQS, RabbitMQ) for async tasks

### Vertical Scaling

Increase instance resources:
- CPU: 2+ cores
- Memory: 4GB+
- Storage: SSD with adequate IOPS

## 🔒 Security Hardening

1. **Firewall Rules**
   ```bash
   sudo ufw allow 22/tcp
   sudo ufw allow 80/tcp
   sudo ufw allow 443/tcp
   sudo ufw enable
   ```

2. **Fail2Ban**
   ```bash
   sudo apt install fail2ban
   sudo systemctl enable fail2ban
   ```

3. **Regular Updates**
   ```bash
   sudo apt update && sudo apt upgrade -y
   npm audit fix
   ```

4. **Secrets Management**
   - Use AWS Secrets Manager
   - Use Google Secret Manager
   - Use HashiCorp Vault
   - Never commit secrets to git

---

**For support, contact your DevOps team or open an issue.**

