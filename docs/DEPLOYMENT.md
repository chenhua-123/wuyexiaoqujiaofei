# 物业管理SaaS系统部署文档

## 部署架构

```
┌─────────────────────────────────────────────────────────┐
│                    腾讯云负载均衡 (CLB)                    │
│                   HTTPS/SSL 终结                          │
└─────────────────────────────────────────────────────────┘
                           │
        ┌──────────────────┼──────────────────┐
        │                  │                  │
┌───────▼────────┐  ┌─────▼──────┐  ┌───────▼────────┐
│   CVM实例 1     │  │  CVM实例 2  │  │   CVM实例 3     │
│   (Docker)     │  │  (Docker)   │  │   (Docker)     │
└────────────────┘  └─────────────┘  └────────────────┘
        │                  │                  │
        └──────────────────┼──────────────────┘
                           │
        ┌──────────────────┼──────────────────┐
        │                  │                  │
┌───────▼────────┐  ┌─────▼──────┐  ┌───────▼────────┐
│  腾讯云MySQL    │  │ 腾讯云Redis │  │  腾讯云COS      │
│   (TencentDB)  │  │             │  │  (文件存储)     │
└────────────────┘  └─────────────┘  └────────────────┘
```

## 环境要求

### 服务器配置（推荐）
- **CPU**: 4核及以上
- **内存**: 8GB及以上
- **硬盘**: 100GB SSD
- **带宽**: 5Mbps及以上
- **操作系统**: CentOS 8 / Ubuntu 20.04 / Debian 11

### 软件依赖
- Docker 20.10+
- Docker Compose 2.0+
- Git

## 腾讯云服务准备

### 1. 购买云服务

#### 云服务器 CVM
```bash
# 推荐配置
实例类型: 标准型 S5
规格: 4核8GB
系统盘: 50GB SSD
数据盘: 100GB SSD
带宽: 5Mbps
```

#### 云数据库 MySQL
```bash
数据库版本: MySQL 8.0
实例规格: 2核4GB
存储空间: 100GB
```

#### 云缓存 Redis
```bash
版本: Redis 7.0
规格: 2GB内存
```

#### 对象存储 COS
```bash
存储桶区域: 广州
访问权限: 私有读写
```

### 2. 配置安全组

#### 入站规则
```
协议   端口      来源        说明
TCP    22       0.0.0.0/0   SSH
TCP    80       0.0.0.0/0   HTTP
TCP    443      0.0.0.0/0   HTTPS
TCP    3000     内网        后端API
```

#### 出站规则
```
协议   端口      目标        说明
ALL    ALL      0.0.0.0/0   全部允许
```

## 部署步骤

### 1. 服务器初始化

```bash
# 连接服务器
ssh root@your-server-ip

# 更新系统
yum update -y  # CentOS
# 或
apt update && apt upgrade -y  # Ubuntu/Debian

# 安装必要工具
yum install -y git vim wget curl  # CentOS
# 或
apt install -y git vim wget curl  # Ubuntu/Debian
```

### 2. 安装Docker和Docker Compose

```bash
# 安装Docker
curl -fsSL https://get.docker.com | bash

# 启动Docker
systemctl start docker
systemctl enable docker

# 安装Docker Compose
curl -L "https://github.com/docker/compose/releases/download/v2.20.0/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
chmod +x /usr/local/bin/docker-compose

# 验证安装
docker --version
docker-compose --version
```

### 3. 克隆项目代码

```bash
# 创建项目目录
mkdir -p /opt/property-saas
cd /opt/property-saas

# 克隆代码（如果有私有仓库）
git clone https://github.com/your-org/property-saas.git .

# 或者直接上传代码到服务器
```

### 4. 配置环境变量

```bash
# 复制环境变量模板
cp backend/.env.example backend/.env

# 编辑环境变量
vim backend/.env
```

```bash
# backend/.env 配置示例
NODE_ENV=production
PORT=3000

# 数据库配置（使用腾讯云MySQL）
DATABASE_URL="mysql://用户名:密码@内网地址:3306/property_saas"

# Redis配置（使用腾讯云Redis）
REDIS_HOST=内网地址
REDIS_PORT=6379
REDIS_PASSWORD=密码

# JWT密钥（务必修改为随机字符串）
JWT_SECRET=your-random-secret-key-change-me-in-production

# 微信支付配置
WECHAT_PAY_APP_ID=你的微信AppID
WECHAT_PAY_MCH_ID=你的商户号
WECHAT_PAY_API_V3_KEY=你的APIv3密钥
WECHAT_PAY_SERIAL_NO=证书序列号
WECHAT_PAY_NOTIFY_URL=https://yourdomain.com/api/v1/payment/wechat/notify

# 支付宝配置
ALIPAY_APP_ID=你的支付宝AppID
ALIPAY_PRIVATE_KEY=你的应用私钥
ALIPAY_PUBLIC_KEY=支付宝公钥
ALIPAY_NOTIFY_URL=https://yourdomain.com/api/v1/payment/alipay/notify
ALIPAY_RETURN_URL=https://yourdomain.com/payment/success

# 腾讯云COS配置
COS_SECRET_ID=你的SecretId
COS_SECRET_KEY=你的SecretKey
COS_BUCKET=你的存储桶名称
COS_REGION=ap-guangzhou

# 腾讯云短信配置
SMS_SECRET_ID=你的SecretId
SMS_SECRET_KEY=你的SecretKey
SMS_APP_ID=你的短信应用ID
SMS_SIGN_NAME=物业管理系统
SMS_TEMPLATE_ID=模板ID
```

### 5. 配置Docker Compose

```bash
# 创建docker-compose环境变量
vim .env
```

```bash
# .env for docker-compose
MYSQL_ROOT_PASSWORD=secure-root-password
MYSQL_USER=property
MYSQL_PASSWORD=secure-user-password
MYSQL_PORT=3306

REDIS_PASSWORD=secure-redis-password
REDIS_PORT=6379

BACKEND_PORT=3000
FRONTEND_PORT=3001
CLIENT_PORT=3002

JWT_SECRET=your-jwt-secret-key
```

### 6. 初始化数据库

```bash
# 进入后端目录
cd backend

# 安装依赖（用于数据库迁移）
npm install

# 运行数据库迁移
npx prisma migrate deploy

# 生成Prisma Client
npx prisma generate

# 创建初始超级管理员（可选）
node scripts/create-admin.js
```

### 7. 启动服务

```bash
# 返回项目根目录
cd /opt/property-saas

# 构建并启动所有服务
docker-compose up -d --build

# 查看服务状态
docker-compose ps

# 查看日志
docker-compose logs -f backend
```

### 8. 配置Nginx（可选，如果不使用Docker中的Nginx）

```bash
# 安装Nginx
yum install -y nginx  # CentOS
# 或
apt install -y nginx  # Ubuntu/Debian

# 配置Nginx
vim /etc/nginx/conf.d/property-saas.conf
```

```nginx
upstream backend {
    server localhost:3000;
}

upstream frontend {
    server localhost:3001;
}

upstream client {
    server localhost:3002;
}

# 重定向HTTP到HTTPS
server {
    listen 80;
    server_name yourdomain.com;
    return 301 https://$server_name$request_uri;
}

# 后端API
server {
    listen 443 ssl http2;
    server_name api.yourdomain.com;

    ssl_certificate /etc/nginx/ssl/cert.pem;
    ssl_certificate_key /etc/nginx/ssl/key.pem;

    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;

    location / {
        proxy_pass http://backend;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # WebSocket支持
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}

# 商家端前端
server {
    listen 443 ssl http2;
    server_name admin.yourdomain.com;

    ssl_certificate /etc/nginx/ssl/cert.pem;
    ssl_certificate_key /etc/nginx/ssl/key.pem;

    location / {
        proxy_pass http://frontend;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}

# 业主端前端
server {
    listen 443 ssl http2;
    server_name app.yourdomain.com;

    ssl_certificate /etc/nginx/ssl/cert.pem;
    ssl_certificate_key /etc/nginx/ssl/key.pem;

    location / {
        proxy_pass http://client;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

```bash
# 测试Nginx配置
nginx -t

# 重启Nginx
systemctl restart nginx
systemctl enable nginx
```

### 9. 配置SSL证书

```bash
# 使用Let's Encrypt免费证书
# 安装Certbot
yum install -y certbot python3-certbot-nginx  # CentOS
# 或
apt install -y certbot python3-certbot-nginx  # Ubuntu/Debian

# 申请证书
certbot --nginx -d yourdomain.com -d api.yourdomain.com -d admin.yourdomain.com -d app.yourdomain.com

# 自动续期
echo "0 0 1 * * /usr/bin/certbot renew --quiet" | crontab -
```

### 10. 配置防火墙

```bash
# CentOS (firewalld)
firewall-cmd --permanent --add-service=http
firewall-cmd --permanent --add-service=https
firewall-cmd --reload

# Ubuntu/Debian (ufw)
ufw allow 80/tcp
ufw allow 443/tcp
ufw enable
```

## 监控和维护

### 查看日志

```bash
# 查看所有服务日志
docker-compose logs -f

# 查看特定服务日志
docker-compose logs -f backend
docker-compose logs -f mysql
docker-compose logs -f redis

# 查看Nginx日志
tail -f /var/log/nginx/access.log
tail -f /var/log/nginx/error.log
```

### 数据备份

```bash
# 创建备份脚本
vim /opt/scripts/backup.sh
```

```bash
#!/bin/bash
# 物业管理SaaS系统备份脚本

BACKUP_DIR="/opt/backups"
DATE=$(date +%Y%m%d_%H%M%S)

# 创建备份目录
mkdir -p $BACKUP_DIR

# 备份MySQL数据库
docker exec property-saas-mysql mysqldump -uroot -p$MYSQL_ROOT_PASSWORD property_saas | gzip > $BACKUP_DIR/mysql_$DATE.sql.gz

# 备份上传文件
tar -czf $BACKUP_DIR/uploads_$DATE.tar.gz /opt/property-saas/backend/uploads

# 保留最近30天的备份
find $BACKUP_DIR -name "*.gz" -mtime +30 -delete

echo "备份完成: $DATE"
```

```bash
# 设置执行权限
chmod +x /opt/scripts/backup.sh

# 添加定时任务（每天凌晨2点备份）
echo "0 2 * * * /opt/scripts/backup.sh" | crontab -
```

### 更新部署

```bash
# 拉取最新代码
cd /opt/property-saas
git pull

# 重新构建并启动
docker-compose down
docker-compose up -d --build

# 运行数据库迁移（如果有新的迁移）
docker-compose exec backend npx prisma migrate deploy
```

### 性能优化

#### 1. MySQL优化

```sql
-- 添加索引
ALTER TABLE repairs ADD INDEX idx_status_created (status, createdAt);
ALTER TABLE bills ADD INDEX idx_household_status (householdId, status);
ALTER TABLE payments ADD INDEX idx_created_status (createdAt, status);
```

#### 2. Redis缓存

确保以下数据使用Redis缓存：
- 租户信息（5分钟）
- 用户会话（JWT有效期）
- 热点数据查询

#### 3. Nginx缓存

```nginx
# 添加到nginx配置
proxy_cache_path /var/cache/nginx levels=1:2 keys_zone=my_cache:10m max_size=1g inactive=60m;

location /api/v1/static/ {
    proxy_cache my_cache;
    proxy_cache_valid 200 60m;
    proxy_pass http://backend;
}
```

## 扩容方案

### 水平扩展

1. 添加更多应用服务器
2. 使用腾讯云CLB进行负载均衡
3. 使用腾讯云MySQL读写分离
4. 使用腾讯云Redis集群

### 数据库分片

当单个租户数据量过大时，可以考虑按租户ID分片。

## 故障排查

### 常见问题

1. **服务无法启动**
   ```bash
   docker-compose logs backend
   检查环境变量配置
   检查数据库连接
   ```

2. **数据库连接失败**
   ```bash
   检查DATABASE_URL配置
   检查MySQL服务状态
   检查防火墙规则
   ```

3. **支付回调失败**
   ```bash
   检查NOTIFY_URL是否可以公网访问
   检查SSL证书
   检查签名验证逻辑
   ```

## 安全建议

1. 定期更新系统和依赖包
2. 使用强密码
3. 启用防火墙
4. 配置SSL证书
5. 限制SSH登录（使用密钥认证）
6. 定期备份数据
7. 监控异常登录
8. 使用腾讯云Web应用防火墙（WAF）

## 联系支持

如有问题，请联系技术支持：
- 邮箱: support@example.com
- 电话: 400-xxx-xxxx
